import { Worker } from "worker_threads";
import path from "path";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export class UploadQueue {
    constructor(maxWorkers, maxQueue) {
        this.queue = [];
        this.workers = [];
        this.activeWorkers = 0;
        this.droppedCount = 0;
        this.maxWorkers = maxWorkers;
        this.maxQueue = maxQueue;
    }
    addTask(task) {
        const totalLoad = this.queue.length + this.activeWorkers;
        if (totalLoad >= this.maxQueue) {
            console.warn("🗑️  Queue full — dropping video:", task.filename);
            this.droppedCount++;
            return;
        }
        this.queue.push(task);
        this.processNext();
    }
    getTotalQueueLength() {
        return this.queue.length + this.activeWorkers;
    }
    getQueueLength() {
        return this.queue.length + this.activeWorkers;
    }
    getMaxQueueLength() {
        return this.maxQueue;
    }
    getDroppedCount() {
        return this.droppedCount;
    }
    processNext() {
        if (this.queue.length === 0 || this.activeWorkers >= this.maxWorkers)
            return;
        const task = this.queue.shift();
        if (!task)
            return;
        this.activeWorkers++;
        this.createWorker(task);
    }
    createWorker(task) {
        const workerPath = path.resolve(__dirname, "../workers/videoWorker.js");
        const worker = new Worker(workerPath);
        worker.postMessage(task);
        worker.on("message", (msg) => {
            if (msg === "done") {
                this.activeWorkers--;
                // Add delay to simulate real processing
                setTimeout(() => {
                    this.processNext();
                }, 5000); // 5 second delay between processing
            }
            else {
                console.log("Worker message:", msg);
            }
        });
        worker.on("error", (err) => {
            console.error("Worker error:", err);
            this.activeWorkers--;
            this.processNext();
        });
        this.workers.push(worker);
    }
}
