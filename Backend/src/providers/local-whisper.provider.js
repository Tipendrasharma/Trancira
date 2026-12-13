import { spawn } from "node:child_process";

import path from "node:path";

let worker = null;

let requestId = 0;

const pending = new Map();
let isReady = false;

function startWorker() {

    if (worker) {
        return;
    }

    console.log("🚀 Starting Whisper Worker...");

    worker = spawn(

        process.env.PYTHON_PATH || "python",

        [
            "-u",
            path.join(
                process.cwd(),
                "python",
                "whisperWorker.py"
            )
        ],

        {
            stdio: ["pipe", "pipe", "pipe"]
        }

    );

    worker.stderr.on("data", (data) => {

        console.log("[PYTHON]", data.toString());

    });

    let buffer = "";

    worker.stdout.on("data", (chunk) => {

        buffer += chunk.toString();

        const lines = buffer.split("\n");

        buffer = lines.pop();

        for (const line of lines) {

            if (!line.trim()) continue;

            let response;

            try {

                response = JSON.parse(line);

            } catch {

                console.error("Invalid JSON:", line);

                continue;

            }

            if (response.ready) {
    isReady = true;
    console.log("✅ Whisper Worker Ready");
    continue;
}

            const promise = pending.get(response.id);

            if (!promise) continue;

            pending.delete(response.id);

            if (response.success) {

                promise.resolve(response);

            } else {

                promise.reject(new Error(response.error));

            }

        }

    });

  worker.on("exit", (code) => {

    console.log(`❌ Whisper Worker exited (${code})`);

    worker = null;
    isReady = false;

    for (const [, promise] of pending) {

        promise.reject(
            new Error("Whisper worker crashed.")
        );

    }

    pending.clear();

    console.log("♻ Restarting worker in 2 seconds...");

    setTimeout(() => {

        startWorker();

    }, 2000);

});
worker.on("error", (err) => {

    console.error("Worker Error");

    console.error(err);

});

}



async function generateTranscript({ audioPath }) {

    return new Promise((resolve, reject) => {

        if (!worker) {

            return reject(new Error("Worker not running"));

        }
        if (!isReady) {
    return reject(
        new Error("Whisper worker is still loading.")
    );
}

        const id = ++requestId;

      const timeout = setTimeout(() => {

    pending.delete(id);

    reject(

        new Error(

            "Whisper timeout."

        )

    );

}, 600000);

pending.set(id,{

    resolve:(data)=>{

        clearTimeout(timeout);

        resolve(data);

    },

    reject:(err)=>{

        clearTimeout(timeout);

        reject(err);

    }

});

        worker.stdin.write(

            JSON.stringify({

                id,

                audioPath

            }) + "\n"

        );

    });

}

process.on("SIGINT", shutdown);

process.on("SIGTERM", shutdown);

function shutdown() {

    console.log("Stopping Whisper Worker...");

    if (worker) {

        worker.kill("SIGTERM");

    }

    process.exit(0);

}
startWorker();

export default {

    generateTranscript

};