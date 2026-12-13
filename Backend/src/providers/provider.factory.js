import localWhisperProvider from "./local-whisper.provider.js";
import groqProvider from "./groq.provider.js";

const providers = {
    local: localWhisperProvider,
    groq: groqProvider,
};


export function getTranscriptProvider(providerName = "local") {
console.log("providerName =>", providerName);
const provider = providers[providerName];

if (!provider) {
    throw new Error("Unsupported provider");
}

return provider;

}