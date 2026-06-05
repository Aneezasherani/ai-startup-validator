import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { auth, db } from "../firebaseConfig";

type AnalysisType = "Quick" | "Detailed" | "Investor" | "Student";

export default function HomeScreen() {
  const [idea, setIdea] = useState("");
  const [result, setResult] = useState("");
  const [analysisType, setAnalysisType] = useState<AnalysisType>("Detailed");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checkingLogin, setCheckingLogin] = useState(true);
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCheckingLogin(false);
        router.replace("/login");
        return;
      }

      setUserEmail(user.email || "");
      await AsyncStorage.setItem("isLoggedIn", "true");
      await AsyncStorage.setItem("userEmail", user.email || "");
      setCheckingLogin(false);
    });

    return unsubscribe;
  }, []);

  const logoutUser = async () => {
    try {
      await signOut(auth);
      await AsyncStorage.removeItem("isLoggedIn");
      await AsyncStorage.removeItem("userEmail");
      await AsyncStorage.removeItem("userName");
      router.replace("/login");
    } catch (error) {
      console.log("Logout error:", error);
    }
  };

  const getPromptByType = () => {
    if (analysisType === "Quick") {
      return `
Analyze this startup idea:

"${idea}"

Mode: Quick Analysis

Give a short and clear answer in this exact format:

Quick Summary:
Explain the idea in 2 simple lines.

Target Audience:
Who will use this product?

Top Strengths:
Give 3 short points.

Top Weaknesses:
Give 3 short points.

Quick Suggestions:
Give 3 simple suggestions.

Revenue Idea:
Give 1 simple way this can make money.

Quick Score:
Give a score out of 10 and one-line reason.

Keep the answer short, simple, and fast to read.
`;
    }

    if (analysisType === "Detailed") {
      return `
Analyze this startup idea:

"${idea}"

Mode: Detailed Startup Analysis

Give a complete answer in this exact format:

Startup Summary:
Explain the idea in 2 simple lines.

Target Audience:
Who are the main users? Mention primary and secondary users.

Problem:
What problem does this startup solve?

Solution:
How does this startup solve the problem?

Competitors:
Mention possible competitors or alternatives.

Unique Selling Point:
What makes this idea different or better?

MVP Features:
Give 5 must-have features for the first version.

Revenue Model:
Give 4 ways this startup can make money.

Strengths:
Give 4 strong points.

Weaknesses:
Give 4 weak points.

Improvement Suggestions:
Give 5 practical suggestions.

Final Score:
Give a score out of 10 and explain why.

Keep the answer clear, useful, and easy for students to understand.
`;
    }

    if (analysisType === "Investor") {
      return `
Analyze this startup idea from an investor point of view:

"${idea}"

Mode: Investor Analysis

Give the answer in this exact format:

Investor Summary:
Explain the idea like you are explaining it to an investor.

Target Market:
Who will pay for this product?

Market Potential:
How big or useful can this market be?

Revenue Model:
How can this startup make money?

Scalability:
Can this startup grow to many users? Explain.

Competitors:
Who are the competitors or alternatives?

Competitive Advantage:
What can make this startup stand out?

Business Risks:
Give 4 risks investors will worry about.

Why Investors May Like It:
Give 4 positive investor points.

MVP Recommendation:
What should be built first to test the idea?

Investment Readiness Score:
Give a score out of 10 and explain why.

Be honest, practical, and business-focused.
`;
    }

    return `
Analyze this startup idea for a student beginner project:

"${idea}"

Mode: Student Project Analysis

Give the answer in this exact format:

Student-Friendly Summary:
Explain the idea in very easy words.

Target Audience:
Who will use this project?

First Version Features:
What 5 features should a student build first?

Suggested Tech Stack:
Suggest simple technologies for frontend, backend, database, and AI.

MVP Plan:
Give a simple step-by-step MVP plan.

Simple Revenue Model:
How can this project make money in the future?

Competitors:
Mention possible similar apps or websites.

Presentation Points:
Give 5 points the student can say during presentation.

Common Mistakes:
Give 4 mistakes to avoid.

How To Make It Resume-Worthy:
Give 5 ideas to make this project impressive.

Project Score:
Give a score out of 10 for a student portfolio project.

Keep the answer beginner-friendly and very practical.
`;
  };

  const saveReportToFirebase = async (
    ideaText: string,
    resultText: string,
    type: AnalysisType
  ) => {
    try {
      const user = auth.currentUser;

      if (!user) {
        router.replace("/login");
        return;
      }

      await addDoc(collection(db, "users", user.uid, "reports"), {
        idea: ideaText,
        result: resultText,
        type,
        date: new Date().toLocaleString(),
        userEmail: user.email,
        createdAt: serverTimestamp(),
      });

      console.log("Report saved to Firebase:", user.uid);
    } catch (error) {
      console.log("Firebase save report error:", error);
      setResult("Report generated, but it could not be saved to Firebase.");
    }
  };

  const validateIdea = async () => {
    if (!idea.trim()) {
      setResult("Please enter a startup idea first.");
      return;
    }

    try {
      setLoading(true);
      setCopied(false);
      setResult("");

      const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY || "";

      if (!apiKey) {
        setResult("Groq API key missing. Please check your .env file.");
        return;
      }

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              {
                role: "system",
                content:
                  "You are a world-class startup mentor. Give simple, practical, honest, and beginner-friendly advice. Always follow the requested format exactly. Do not use markdown bold symbols.",
              },
              {
                role: "user",
                content: getPromptByType(),
              },
            ],
            temperature: 0.7,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.log(data);
        setResult(data.error?.message || "Something went wrong with Groq API.");
        return;
      }

      const text = data.choices?.[0]?.message?.content || "No response found.";

      setResult(text);
      await saveReportToFirebase(idea, text, analysisType);
    } catch (error) {
      console.log(error);
      setResult("Error generating AI response. Please check internet or API key.");
    } finally {
      setLoading(false);
    }
  };

  const copyResult = async () => {
    if (!result) return;

    await Clipboard.setStringAsync(result);
    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const clearInputAndResult = () => {
    setIdea("");
    setResult("");
    setCopied(false);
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

  const renderAnalysis = (textToRender: string) => {
    return textToRender.split("\n").map((line, index) => {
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

  if (checkingLogin) {
    return (
      <View style={styles.centerPage}>
        <ActivityIndicator color="#2563EB" size="large" />
        <Text style={styles.loadingText}>Checking session...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.badge}>PitchPal AI</Text>

        <Text style={styles.heroTitle}>Turn rough ideas into startup reports</Text>

        <Text style={styles.heroSubtitle}>
          PitchPal AI helps you turn raw startup ideas into clear AI-powered
          reports with target audience, competitors, MVP features, revenue
          model, risks, and score.
        </Text>

        {userEmail ? (
          <Text style={styles.loggedInText}>Signed in as {userEmail}</Text>
        ) : null}

        <View style={styles.topButtonRow}>
          <Pressable
            onPress={() => router.push("/reports")}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Saved Reports</Text>
          </Pressable>

          <Pressable onPress={logoutUser} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Logout</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Analysis type</Text>

        <View style={styles.modeRow}>
          {(["Quick", "Detailed", "Investor", "Student"] as AnalysisType[]).map(
            (type) => (
              <Pressable
                key={type}
                onPress={() => {
                  setAnalysisType(type);
                  setResult("");
                  setCopied(false);
                }}
                style={[
                  styles.modeButton,
                  analysisType === type && styles.activeModeButton,
                ]}
              >
                <Text
                  style={[
                    styles.modeButtonText,
                    analysisType === type && styles.activeModeButtonText,
                  ]}
                >
                  {type}
                </Text>
              </Pressable>
            )
          )}
        </View>

        <Text style={styles.helperText}>
          {analysisType === "Quick" &&
            "Quick creates a short summary with top strengths, weaknesses, suggestions, and score."}
          {analysisType === "Detailed" &&
            "Detailed creates a complete startup report with competitors, MVP features, revenue model, and score."}
          {analysisType === "Investor" &&
            "Investor checks market potential, scalability, risks, revenue, and investment readiness."}
          {analysisType === "Student" &&
            "Student gives project features, tech stack, MVP plan, presentation points, and resume tips."}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Startup idea</Text>

        <TextInput
          placeholder="Example: AI app that helps students find internships"
          placeholderTextColor="#94A3B8"
          value={idea}
          onChangeText={setIdea}
          multiline
          textAlignVertical="top"
          style={styles.textArea}
        />

        <Pressable
          onPress={validateIdea}
          disabled={loading}
          style={[styles.generateButton, loading && styles.disabledButton]}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.generateButtonText}>Generating report...</Text>
            </View>
          ) : (
            <Text style={styles.generateButtonText}>
              Generate {analysisType} Report
            </Text>
          )}
        </Pressable>

        <Pressable onPress={clearInputAndResult} style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Clear</Text>
        </Pressable>
      </View>

      {result ? (
        <View style={styles.reportCard}>
          <View style={styles.reportHeader}>
            <Text style={styles.reportTitle}>{analysisType} Report</Text>

            <Pressable
              onPress={copyResult}
              style={[styles.copyButton, copied && styles.copiedButton]}
            >
              <Text style={styles.copyButtonText}>
                {copied ? "Copied" : "Copy"}
              </Text>
            </Pressable>
          </View>

          <View>{renderAnalysis(result)}</View>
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
    marginBottom: 14,
  },
  loggedInText: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "800",
    marginBottom: 14,
  },
  topButtonRow: {
    flexDirection: "row",
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  secondaryButton: {
    flex: 1,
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
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 12,
  },
  modeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  modeButton: {
    backgroundColor: "#F1F5F9",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  activeModeButton: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  modeButtonText: {
    color: "#334155",
    fontWeight: "900",
  },
  activeModeButtonText: {
    color: "#FFFFFF",
  },
  helperText: {
    marginTop: 12,
    color: "#64748B",
    fontSize: 14,
    lineHeight: 20,
  },
  textArea: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 16,
    padding: 15,
    minHeight: 145,
    marginBottom: 14,
    fontSize: 16,
    color: "#0F172A",
    lineHeight: 23,
  },
  generateButton: {
    backgroundColor: "#2563EB",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  disabledButton: {
    backgroundColor: "#93C5FD",
  },
  generateButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  clearButton: {
    backgroundColor: "#F1F5F9",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  clearButtonText: {
    color: "#334155",
    fontSize: 15,
    fontWeight: "900",
  },
  reportCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },
  reportTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
    flex: 1,
  },
  copyButton: {
    backgroundColor: "#2563EB",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  copiedButton: {
    backgroundColor: "#10B981",
  },
  copyButtonText: {
    color: "#FFFFFF",
    fontWeight: "900",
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