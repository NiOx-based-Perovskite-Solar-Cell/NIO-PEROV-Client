import { useState } from "react";
import Link from "next/link";
import AuthLayout, { GoogleButton, AUTH_COLORS, getGoogleLoginUrl } from "@/comps/layouts/AuthLayout";
import { useT } from "@/i18n/LanguageContext";

// Sign-up is the same Google flow as login: the first sign-in creates the account (role = user)
export default function RegisterPage() {
    const [loading, setLoading] = useState(false);
    const { t } = useT();

    const handleGoogleRegister = () => {
        setLoading(true);
        window.location.href = getGoogleLoginUrl();
    };

    return (
        <AuthLayout
            title={`${t("Create account")} | NIO-PEROV`}
            eyebrow="NiOx-based Perovskite Solar Cell Database"
            heading={
                <>
                    {t("Create")}{" "}
                    <em className="italic font-normal" style={{ color: AUTH_COLORS.accent }}>
                        {t("account")}
                    </em>
                </>
            }
            subtitle={t("Sign up to start storing and managing your research data")}
            footer={
                <>
                    {t("Already have an account?")}{" "}
                    <Link href="/login" className="font-medium underline underline-offset-2" style={{ color: AUTH_COLORS.accent }}>
                        {t("Sign in")}
                    </Link>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <GoogleButton onClick={handleGoogleRegister} disabled={loading}>
                    {loading ? t("Redirecting to Google...") : t("Sign up with Google")}
                </GoogleButton>
            </div>
        </AuthLayout>
    );
}
