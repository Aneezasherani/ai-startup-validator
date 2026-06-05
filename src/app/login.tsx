import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { auth } from "../firebaseConfig";

export default function LoginScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const loginUser = async () => {
        if (!email.trim() || !password.trim()) {
            setMessage("Please enter email and password.");
            return;
        }

        try {
            setLoading(true);
            setMessage("Signing in...");

            const userCredential = await signInWithEmailAndPassword(
                auth,
                email.trim(),
                password
            );

            await AsyncStorage.setItem("isLoggedIn", "true");
            await AsyncStorage.setItem("userEmail", userCredential.user.email || "");

            router.replace("/");
        } catch (error: any) {
            console.log("LOGIN ERROR:", error);

            if (error.code === "auth/invalid-email") {
                setMessage("Invalid email format.");
            } else if (error.code === "auth/invalid-credential") {
                setMessage("Wrong email or password. Please sign up first.");
            } else if (error.code === "auth/operation-not-allowed") {
                setMessage("Email/Password login is not enabled in Firebase.");
            } else {
                setMessage(error.message || "Login failed.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.page} contentContainerStyle={styles.content}>
            <View style={styles.card}>
                <Text style={styles.badge}>PitchPal AI</Text>

                <Text style={styles.title}>Welcome back</Text>

                <Text style={styles.subtitle}>
                    Sign in to turn startup ideas into AI-powered reports.
                </Text>

                <Text style={styles.label}>Email</Text>
                <TextInput
                    placeholder="you@example.com"
                    placeholderTextColor="#94A3B8"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                    placeholder="Enter your password"
                    placeholderTextColor="#94A3B8"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    style={styles.input}
                />

                {message ? <Text style={styles.message}>{message}</Text> : null}

                <Pressable
                    onPress={loginUser}
                    disabled={loading}
                    style={[styles.primaryButton, loading && styles.disabledButton]}
                >
                    {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.primaryButtonText}>Sign in</Text>
                    )}
                </Pressable>

                <Pressable
                    onPress={() => router.push("/signup")}
                    style={styles.secondaryButton}
                >
                    <Text style={styles.secondaryButtonText}>Create an account</Text>
                </Pressable>
            </View>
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
        paddingTop: 80,
        paddingBottom: 40,
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        shadowColor: "#0F172A",
        shadowOpacity: 0.08,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
    },
    badge: {
        alignSelf: "center",
        backgroundColor: "#DBEAFE",
        color: "#1D4ED8",
        paddingVertical: 7,
        paddingHorizontal: 14,
        borderRadius: 999,
        fontSize: 13,
        fontWeight: "800",
        marginBottom: 18,
    },
    title: {
        fontSize: 34,
        fontWeight: "900",
        color: "#0F172A",
        textAlign: "center",
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: "#64748B",
        textAlign: "center",
        lineHeight: 24,
        marginBottom: 28,
    },
    label: {
        fontSize: 15,
        fontWeight: "800",
        color: "#334155",
        marginBottom: 8,
    },
    input: {
        backgroundColor: "#F8FAFC",
        borderWidth: 1,
        borderColor: "#CBD5E1",
        borderRadius: 14,
        padding: 15,
        fontSize: 16,
        color: "#0F172A",
        marginBottom: 16,
    },
    message: {
        color: "#DC2626",
        fontWeight: "700",
        textAlign: "center",
        lineHeight: 21,
        marginBottom: 14,
    },
    primaryButton: {
        backgroundColor: "#2563EB",
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: "center",
        marginBottom: 12,
    },
    disabledButton: {
        backgroundColor: "#93C5FD",
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "900",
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
});