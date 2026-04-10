import type { Config } from "tailwindcss";

export default <Partial<Config>>{
    theme: {
        extend: {
            colors: {
                ink: "#111315",
                sand: "#f3ebdf",
                coral: "#ff7a59",
                teal: "#6dd3ce",
                gold: "#f2c14e",
            },
            boxShadow: {
                soft: "0 24px 80px rgba(0, 0, 0, 0.32)",
            },
            animation: {
                float: "float 6s ease-in-out infinite",
                pulsebar: "pulsebar 1.2s ease-in-out infinite",
            },
            keyframes: {
                float: {
                    "0%, 100%": { transform: "translateY(0px)" },
                    "50%": { transform: "translateY(-8px)" },
                },
                pulsebar: {
                    "0%, 100%": { transform: "scaleY(0.45)", opacity: "0.4" },
                    "50%": { transform: "scaleY(1)", opacity: "1" },
                },
            },
        },
    },
};
