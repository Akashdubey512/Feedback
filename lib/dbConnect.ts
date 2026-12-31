import mongoose from "mongoose";

declare global {
    var mongooseConnectPromise: Promise<typeof mongoose> | undefined;
}

export const dbConnect = async (): Promise<void> => {
    // Trust Mongoose's live connection state instead of a module-local flag,
    // which stays truthy after a disconnect or across HMR/route bundles.
    if (mongoose.connection.readyState === 1) {
        return;
    }
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error("Missing MONGODB_URI environment variable");
    }

    if (!globalThis.mongooseConnectPromise) {
        globalThis.mongooseConnectPromise = mongoose.connect(mongoUri);
    }

    const connectPromise = globalThis.mongooseConnectPromise;
    try {
        await connectPromise;
        console.log("database connected");
    } catch (error) {
        console.error("Error connecting to database:", error);
        throw error;
    } finally {
        if (globalThis.mongooseConnectPromise === connectPromise) {
            globalThis.mongooseConnectPromise = undefined;
        }
    }
};