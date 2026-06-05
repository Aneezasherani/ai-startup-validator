import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    orderBy,
    query,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { auth, db } from "../firebaseConfig";

type AnalysisType = "Quick" | "Detailed" | "Investor" | "Student";

type SavedReport = {
    id: string;
    idea: string;
    result: string;
    type: AnalysisType;
    date: string;
};

export default function ReportsScreen() {
    const [reports, setReports] = useState<SavedReport[]>([]);
    const [selectedReport, setSelectedReport] = useState<SavedReport | null>(null);
    const [copiedId, setCopiedId] = useState("");
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState("");

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                setLoading(false);
                router.replace("/login");
                return;
            }

            setUserId(user.uid);
            await loadReports(user.uid);
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const loadReports = async (uid: string) => {
        try {
            const reportsRef = collection(db, "users", uid, "reports");
            const reportsQuery = query(reportsRef, orderBy("createdAt", "desc"));
            const snapshot = await getDocs(reportsQuery);

            const userReports: SavedReport[] = snapshot.docs.map((item) => {
                const data = item.data();

                return {
                    id: item.id,
                    idea: data.idea || "",
                    result: data.result || "",
                    type: data.type || "Detailed",
                    date: data.date || "",
                };
            });

            setReports(userReports);
        } catch (error) {
            console.log("Error loading Firebase reports:", error);
        }
    };

    const deleteReport = async (id: string) => {
        try {
            if (!userId) return;

            await deleteDoc(doc(db, "users", userId, "reports", id));

            const updatedReports = reports.filter((item) => item.id !== id);
            setReports(updatedReports);

            if (selectedReport?.id === id) {
                setSelectedReport(null);
            }
        } catch (error) {
            console.log("Error deleting Firebase report:", error);
        }
    };

    const clearAllReports = async () => {
        try {
            if (!userId) return;

            for (const item of reports) {
                await deleteDoc(doc(db, "users", userId, "reports", item.id));
            }

            setReports([]);
            setSelectedReport(null);
        } catch (error) {
            console.log("Error clearing Firebase reports:", error);
        }
    };

    const copyReport = async (report: SavedReport) => {
        const fullText = `Startup Idea:\n${report.idea}\n\nAnalysis Type:\n${report.type}\n\nReport:\n${report.result}`;

        await Clipboard.setStringAsync(fullText);
        setCopiedId(report.id);

        setTimeout(() => {
            setCopiedId("");
        }, 2000);
    };

    const isHeading = (line: string) => {
        const cleanLine = line.trim();

        if (!cleanLine) return false;

        return (
            cleanLine.endsWith(":") ||
            cleanLine.includes("Summary") ||
            cleanLine.includes("Target Audience") ||
            cleanLine.includes("Target Market") ||
            cleanLine.includes("Problem") ||
            cleanLine.includes("Solution") ||
            cleanLine.includes("Competitors") ||
            cleanLine.includes("Unique Selling Point") ||
            cleanLine.includes("Competitive Advantage") ||
            cleanLine.includes("MVP Features") ||
            cleanLine.includes("MVP Plan") ||
            cleanLine.includes("MVP Recommendation") ||
            cleanLine.includes("Revenue Model") ||
            cleanLine.includes("Revenue Idea") ||
            cleanLine.includes("Strengths") ||
            cleanLine.includes("Weaknesses") ||
            cleanLine.includes("Suggestions") ||
            cleanLine.includes("Market Potential") ||
            cleanLine.includes("Scalability") ||
            cleanLine.includes("Business Risks") ||
            cleanLine.includes("Why Investors May Like It") ||
            cleanLine.includes("First Version Features") ||
            cleanLine.includes("Suggested Tech Stack") ||
            cleanLine.includes("Presentation Points") ||
            cleanLine.includes("Common Mistakes") ||
            cleanLine.includes("Resume-Worthy") ||
            cleanLine.includes("Score")
        );
    };

    const cleanMarkdown = (text: string) => {
        return text.replace(/\*\*/g, "").replace(/\*/g, "").trim();
    };

    const renderReportText = (text: string) => {
        return text.split("\n").map((line, index) => {
            const cleanLine = cleanMarkdown(line);

            if (!cleanLine) {
                return <View key={index} style={{ height: 8 }} />;
            }

            if (isHeading(cleanLine)) {
                return (
                    <Text key={index} style={styles.reportHeading}>
                        {cleanLine}
                    </Text>
                );
            }

            return (
                <Text key={index} style={styles.reportText}>
                    {cleanLine}
                </Text>
            );
        });
    };

    if (loading) {
        return (
            <View style={styles.centerPage}>
                <ActivityIndicator color="#2563EB" size="large" />
                <Text style={styles.loadingText}>Loading your reports...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.page} contentContainerStyle={styles.content}>
            <View style={styles.heroCard}>
                <Text style={styles.badge}>PitchPal AI</Text>

                <Text style={styles.heroTitle}>Saved Reports</Text>

                <Text style={styles.heroSubtitle}>
                    Open, copy, and manage reports generated by PitchPal AI.
                </Text>

                <Pressable onPress={() => router.push("/")} style={styles.secondaryButton}>
                    <Text style={styles.secondaryButtonText}>Back to Validator</Text>
                </Pressable>
            </View>

            {reports.length > 0 ? (
                <Pressable onPress={clearAllReports} style={styles.dangerOutlineButton}>
                    <Text style={styles.dangerOutlineText}>Clear All Reports</Text>
                </Pressable>
            ) : null}

            {reports.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No reports yet</Text>
                    <Text style={styles.emptyText}>
                        Generate a startup report first. It will appear here automatically.
                    </Text>
                </View>
            ) : (
                reports.map((item) => (
                    <View key={item.id} style={styles.reportListCard}>
                        <Text style={styles.reportIdea} numberOfLines={2}>
                            {item.idea}
                        </Text>

                        <Text style={styles.reportMeta}>
                            {item.type} Report • {item.date}
                        </Text>

                        <View style={styles.actionRow}>
                            <Pressable
                                onPress={() => setSelectedReport(item)}
                                style={styles.primarySmallButton}
                            >
                                <Text style={styles.primarySmallButtonText}>Open</Text>
                            </Pressable>

                            <Pressable
                                onPress={() => copyReport(item)}
                                style={[
                                    styles.secondarySmallButton,
                                    copiedId === item.id && styles.successSmallButton,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.secondarySmallButtonText,
                                        copiedId === item.id && styles.successSmallButtonText,
                                    ]}
                                >
                                    {copiedId === item.id ? "Copied" : "Copy"}
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => deleteReport(item.id)}
                                style={styles.secondarySmallButton}
                            >
                                <Text style={styles.secondarySmallButtonText}>Delete</Text>
                            </Pressable>
                        </View>
                    </View>
                ))
            )}

            {selectedReport ? (
                <View style={styles.fullReportCard}>
                    <View style={styles.fullReportHeader}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.fullReportTitle}>Full Report</Text>
                            <Text style={styles.fullReportMeta}>
                                {selectedReport.type} Report • {selectedReport.date}
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => setSelectedReport(null)}
                            style={styles.closeButton}
                        >
                            <Text style={styles.closeButtonText}>Close</Text>
                        </Pressable>
                    </View>

                    <Text style={styles.ideaLabel}>Startup Idea</Text>
                    <Text style={styles.ideaText}>{selectedReport.idea}</Text>

                    <View>{renderReportText(selectedReport.result)}</View>
                </View>
            ) : null}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#F8FAFC",
    },
    content: {
        padding: 20,
        paddingTop: 50,
        paddingBottom: 40,
    },
    centerPage: {
        flex: 1,
        backgroundColor: "#F8FAFC",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    loadingText: {
        marginTop: 14,
        fontSize: 16,
        color: "#475569",
        fontWeight: "800",
    },
    heroCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        marginBottom: 18,
        shadowColor: "#0F172A",
        shadowOpacity: 0.08,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
    },
    badge: {
        alignSelf: "flex-start",
        backgroundColor: "#DBEAFE",
        color: "#1D4ED8",
        paddingVertical: 7,
        paddingHorizontal: 14,
        borderRadius: 999,
        fontSize: 13,
        fontWeight: "900",
        marginBottom: 16,
    },
    heroTitle: {
        fontSize: 34,
        fontWeight: "900",
        color: "#0F172A",
        lineHeight: 40,
        marginBottom: 10,
    },
    heroSubtitle: {
        fontSize: 16,
        color: "#64748B",
        lineHeight: 24,
        marginBottom: 16,
    },
    secondaryButton: {
        backgroundColor: "#EFF6FF",
        paddingVertical: 14,
        borderRadius: 14,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    secondaryButtonText: {
        color: "#1D4ED8",
        fontSize: 15,
        fontWeight: "900",
    },
    dangerOutlineButton: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#FCA5A5",
        paddingVertical: 13,
        borderRadius: 14,
        alignItems: "center",
        marginBottom: 16,
    },
    dangerOutlineText: {
        color: "#DC2626",
        fontWeight: "900",
        fontSize: 15,
    },
    emptyCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 22,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        alignItems: "center",
    },
    emptyTitle: {
        fontSize: 22,
        fontWeight: "900",
        color: "#0F172A",
        marginBottom: 8,
    },
    emptyText: {
        color: "#64748B",
        fontSize: 16,
        lineHeight: 24,
        textAlign: "center",
    },
    reportListCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 18,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        marginBottom: 14,
    },
    reportIdea: {
        fontSize: 18,
        fontWeight: "900",
        color: "#0F172A",
        marginBottom: 6,
    },
    reportMeta: {
        fontSize: 13,
        color: "#64748B",
        marginBottom: 12,
        fontWeight: "700",
    },
    actionRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    primarySmallButton: {
        backgroundColor: "#2563EB",
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 999,
    },
    primarySmallButtonText: {
        color: "#FFFFFF",
        fontWeight: "900",
    },
    secondarySmallButton: {
        backgroundColor: "#F1F5F9",
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "#E2E8F0",
    },
    secondarySmallButtonText: {
        color: "#334155",
        fontWeight: "900",
    },
    successSmallButton: {
        backgroundColor: "#10B981",
        borderColor: "#10B981",
    },
    successSmallButtonText: {
        color: "#FFFFFF",
    },
    fullReportCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 18,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        marginTop: 8,
        shadowColor: "#0F172A",
        shadowOpacity: 0.06,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 3,
    },
    fullReportHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 16,
    },
    fullReportTitle: {
        fontSize: 24,
        fontWeight: "900",
        color: "#0F172A",
    },
    fullReportMeta: {
        color: "#64748B",
        marginTop: 4,
        fontWeight: "700",
    },
    closeButton: {
        backgroundColor: "#F1F5F9",
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "#E2E8F0",
    },
    closeButtonText: {
        color: "#334155",
        fontWeight: "900",
    },
    ideaLabel: {
        fontSize: 14,
        color: "#64748B",
        fontWeight: "900",
        marginBottom: 6,
    },
    ideaText: {
        fontSize: 16,
        color: "#0F172A",
        lineHeight: 24,
        fontWeight: "800",
        marginBottom: 10,
    },
    reportHeading: {
        fontSize: 19,
        fontWeight: "900",
        color: "#1D4ED8",
        marginTop: 14,
        marginBottom: 6,
        lineHeight: 26,
    },
    reportText: {
        fontSize: 16,
        color: "#334155",
        lineHeight: 25,
        marginBottom: 5,
    },
});