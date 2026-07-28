import { ObjectId } from "mongodb";
import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import { UserScriptState } from "../../data/general/UserScriptState";

export type ActionType<T> = (ctx: Context<Update>, user: {[x: string]: string}, set: (key: string) => (value: string) => Promise<number>, additionalData: T) => void;
export type Message = (startState: UserScriptState, action: ActionType<Operation>) => Telegraf<Context<Update>>

export type Operation = {
    phone_number: string[];
    text: string,
    photo: string[],
    file: string[],
    stickers: string,
    video: string[],
    location: number[],
    polls: string,
    voice: string,
    audio: string,
    video_circle: string
}

export type MongoDBReturnType = {
    _id: ObjectId;
    title: string;
    teacher: string;
    date: string;
    time: string;
    count: number;
    link: string;
}

export type IndividualArray = {
    [key: string]: any[]
}