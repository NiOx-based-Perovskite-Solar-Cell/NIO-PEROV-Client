import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import AuthLayout, { GoogleButton, AuthError, AUTH_COLORS, getGoogleLoginUrl } from "@/comps/layouts/AuthLayout";
import { useT } from "@/i18n/LanguageContext";

// error codes sent back by the server's /auth/google/callback
const LOGIN_ERRORS: Record<string, string> = {
    access_denied: "Google sign-in was cancelled",
    invalid_state: "Your sign-in session expired. Please try again.",
    inactive: "This account has been suspended",
};

export default function LoginPage() {
    const router = useRouter();
    const { t } = useT();

    const [loading, setLoading] = useState(false);

    const errorCode = router.query.error;
    const error =
        typeof errorCode === "string" && errorCode
            ? t(LOGIN_ERRORS[errorCode] || "Sign-in failed. Please try again.")
            : "";

    const handleGoogleLogin = () => {
        setLoading(true);
        window.location.href = getGoogleLoginUrl();
    };

    return (
        <AuthLayout
            title={`${t("Sign in")} | NIO-PEROV`}
            eyebrow="NiOx-based Perovskite Solar Cell Database"
            heading={
                <>
                    {t("Sign")}{" "}
                    <em className="italic font-normal" style={{ color: AUTH_COLORS.accent }}>
                        {t("in")}
                    </em>
                </>
            }
            subtitle={t("Sign in to manage your research data")}
            // footer={
            //     <>
            //         ยังไม่มีบัญชีผู้ใช้?{" "}
            //         <Link href="/register" className="font-medium underline underline-offset-2" style={{ color: AUTH_COLORS.accent }}>
            //             สร้างบัญชีใหม่
            //         </Link>
            //     </>
            // }
        >
            <div className="flex flex-col gap-4">
                <AuthError message={error} />

                <GoogleButton onClick={handleGoogleLogin} disabled={loading}>
                    {loading ? t("Redirecting to Google...") : t("Sign in with Google")}
                </GoogleButton>
            </div>
        </AuthLayout>
    );
}
