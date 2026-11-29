import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
    server: {
        proxy: {
            "/api": {
                target: "http://localhost:3000",
                changeOrigin: true
            }
        }
    },
    build: {
        rollupOptions: {
            input: {
                about:             resolve(__dirname, "about.html"),
                genSettings:       resolve(__dirname, "gen-settings.html"),
                globalLeaderboard: resolve(__dirname, "globalleaderboard.html"),
                help:              resolve(__dirname, "help.html"),
                index:             resolve(__dirname, "index.html"),
                login:             resolve(__dirname, "login.html"),
                main:              resolve(__dirname, "main.html"),
                menu:              resolve(__dirname, "menu.html"),
                profile:           resolve(__dirname, "profile.html"),
                quizResults:       resolve(__dirname, "quiz-results.html"),
                rooms:             resolve(__dirname, "rooms.html"),
                settings:          resolve(__dirname, "settings.html"),
                template:          resolve(__dirname, "template.html"),
                upload:            resolve(__dirname, "upload.html")
            }
        }
    }
});