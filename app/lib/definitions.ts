import type { NextRequest } from "next/server";

export type ServerStatus = {
    connection_info: string;
    gamestate: number;
    map: string;
    name: string;
    players: number;
    round_duration: number;
    round_id: number;
    security_level: string;
    server_status: number;
    err_str?: string;
};

export type Player = {
    ckey: string;
    byond_key: string;
    first_seen: string;
    last_seen: string;
    first_seen_round: number;
    last_seen_round: number;
    byond_age: string;
    characters: [string, number][];
    roletime: { job: string; minutes: number }[];
    activity: [string, number][];
    achievements: {
        achievement_key: string;
        achievement_version: number;
        achievement_type: string | null;
        achievement_name: string | null;
        achievement_description: string | null;
        value: number | null;
        timestamp: string;
    }[];
    bans: Ban[];
};

export type Death = {
    name: string;
    job: string;
    pod: string;
    bruteloss: number;
    fireloss: number;
    oxyloss: number;
    toxloss: number;
    last_words: string | null;
    suicide: boolean;
    round_id: number | null;
    tod: string;
};

export type Citation = {
    sender: string;
    recipient: string;
    crime: string;
    crime_desc: string | null;
    fine: number | null;
    timestamp: string;
    round_id: number | null;
};

export type OverviewData = {
    round_id: number;
    threat_level: number;
    dynamic_tier: number;
    citations: number;
    crimes: number;
    deaths: number;
    antagonist_count: number;
    unique_antagonist_count: number;
    readied_players: number;
    players: number;
    duration: number;
    time: string;
};

export type RoundData = {
    round_id: number;
    map_name: string;
    station_name: string | null;
    commit_hash: string | null;
    shuttle_name: string | null;
    initialize_datetime: string;
    start_datetime: string | null;
    end_datetime: string | null;
    shutdown_datetime: string | null;
    dynamic_tier: number | null;
    population: [string, number][];
    antagonists: Antagonist[];
    nukedisk: {
        x: number | null;
        y: number | null;
        z: number | null;
        holder: string | null;
    } | null;
    storyteller: string | null;
};

export type ExtendedRoundData = RoundData & {
    round_pictures: RoundPicture[];
    log_files: {
        name: string;
        src: string | null;
    }[];
    character_logs: CharacterLogs | null;
    roundend_stats: RoundStats | null;
};

export type CharacterLogs = {
    version: number;
    indices: Record<string, number>;
    characters: {
        name: string;
        ckey: string;
        icon: string;
        job: string;
        special_roles: string[];
    }[];
};

export type Picture = {
    tag: unknown; // ?
    id: string;
    desc: string | null;
    name: string | null;
    caption: string | null;
    pixel_size_x: number;
    pixel_size_y: number;
    logpath: string;
};

type RoundPicture = Omit<Picture, "logpath" | "tag"> & { src: string };

export type RawRoundStats = {
    escapees: {
        humans: Record<string, RoundPlayer> | [];
        silicons: Record<string, RoundPlayer> | [];
        others: Record<string, RoundPlayer> | [];
    };
    abandoned: {
        humans: Record<string, RoundPlayer> | [];
        silicons: Record<string, RoundPlayer> | [];
        others: Record<string, RoundPlayer> | [];
    };
    ghosts: Record<string, RoundPlayer> | [];
    "additional data": {
        "station integrity": number;
        [key: string]: unknown;
    };
};

export type RoundStats = {
    living: {
        humans: RoundPlayer[];
        silicons: RoundPlayer[];
        others: RoundPlayer[];
    };
    ghosts: RoundPlayer[];
    station_integrity: number;
} | null;

export type RoundPlayer = {
    real_name?: string;
    name: string;
    ckey: string | null;
    job: string | null;
    species: string | null;
    module: string | null;
};

export type Antagonist = {
    key: string;
    name: string;
    antagonist_name: string;
    objectives: {
        text: string;
        result: string;
    }[];
};

export interface ProxyRule {
    matcher: string[];
    condition: (request: NextRequest) => boolean;
    action: (request: NextRequest) => Promise<Response | undefined>;
}

export type TicketLog = {
    action: string;
    message: string;
    sender: string | null;
    recipient: string | null;
    timestamp: string;
};

export type TicketGroup = {
    ticket_id: number;
    round_id: number;
    logs: TicketLog[];
};

export type Message = {
    id: number;
    targetckey: string;
    adminckey: string;
    text: string;
    timestamp: string;
    server: string | null;
    round_id: number | null;
    expire_timestamp: string | null;
    severity: string | null;
    playtime: number | null;
    days_passed: number;
};

export type Manifest = {
    id: number;
    round_id: number | null;
    ckey: string;
    character_name: string;
    job: string;
    special: string | null;
    latejoin: boolean;
    timestamp: string;
};

export type Friendship = {
    id: number;
    user_ckey: string;
    friend_ckey: string;
    status: "pending" | "accepted" | "declined" | "removed";
    created_at: string;
    updated_at: string;
};

export type FriendsData = {
    friends: Friendship[];
    received: Friendship[];
    sent: Friendship[];
};

export type Ban = {
    bantime: string;
    round_id: number | null;
    roles: string | null;
    expiration_time: string | null;
    reason: string;
    ckey: string | null;
    a_ckey: string;
    unbanned_datetime: string | null;
    unbanned_ckey: string | null;
};
