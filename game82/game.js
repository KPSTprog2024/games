"use strict";
// Scoring, game actions and record formats from the original ゼロワンしりとり.
const STORAGE_KEY = "zeroOneShiritori.appData";
const PLAYER_COLORS = [
    "#4A90E2",
    "#F28C45",
    "#8B6BC8",
    "#36A875",
    "#E86C9A",
    "#D6A517"
];
const PLAYER_EMOJIS = [
    "🐶",
    "🐱",
    "🐰",
    "🐼",
    "🦊",
    "🐸"
];
const CRICKET_BLOCKS = [
    2,
    3,
    4,
    5,
    6,
    7,
    8
];
const makeId = ()=>typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const nowIso = ()=>new Date().toISOString();
function extractPlayerEmoji(value) {
    if (!value) return null;
    const segmenter = new Intl.Segmenter("ja", {
        granularity: "grapheme"
    });
    const symbol = Array.from(segmenter.segment(value.trim()), (item)=>item.segment)[0];
    return symbol && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(symbol) ? symbol : null;
}
function playerEmoji(value, fallbackIndex = 0) {
    return extractPlayerEmoji(value) ?? PLAYER_EMOJIS[Math.max(0, fallbackIndex) % PLAYER_EMOJIS.length];
}
const defaultSettings = {
    targetScore: 51,
    minimumCharacters: 3,
    timerEnabled: true,
    turnLimitSeconds: 20,
    finalZone: 20,
    soundEnabled: true
};
function makeDefaultData() {
    const createdAt = nowIso();
    const players = [
        {
            id: makeId(),
            name: PLAYER_EMOJIS[0],
            age: null,
            color: PLAYER_COLORS[0],
            createdAt,
            updatedAt: createdAt
        },
        {
            id: makeId(),
            name: PLAYER_EMOJIS[1],
            age: null,
            color: PLAYER_COLORS[1],
            createdAt,
            updatedAt: createdAt
        }
    ];
    return {
        version: 2,
        selectedMode: "zeroOne",
        players,
        settings: defaultSettings,
        selectedPlayerIds: players.map((player)=>player.id),
        activeGame: null,
        history: []
    };
}
function formatDateTime(iso) {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }).format(new Date(iso));
}
function formatResultStamp(iso) {
    if (!iso) return {
        date: "—",
        time: "—"
    };
    const value = new Date(iso);
    return {
        date: new Intl.DateTimeFormat("ja-JP", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(value),
        time: new Intl.DateTimeFormat("ja-JP", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
        }).format(value)
    };
}
function formatDuration(ms) {
    if (!Number.isFinite(ms)) return "0.0秒";
    return `${(Math.max(0, ms) / 1000).toFixed(1)}秒`;
}
function calculateMove(score, direction, characters, target) {
    const nextScore = score + direction * characters;
    const won = nextScore === target;
    const crossedTarget = !won && (score - target) * (nextScore - target) < 0;
    const nextDirection = crossedTarget ? direction === 1 ? -1 : 1 : direction;
    return {
        nextScore,
        won,
        crossedTarget,
        nextDirection
    };
}
function sanitizeData(raw) {
    if (!raw || typeof raw !== "object") return null;
    const data1 = raw;
    if (data1.version !== 1 && data1.version !== 2 || !Array.isArray(data1.players) || !Array.isArray(data1.history)) return null;
    const players = data1.players.map((player, index)=>({
            ...player,
            name: playerEmoji(player.name, index)
        }));
    const emojiByPlayerId = new Map(players.map((player)=>[
            player.id,
            player.name
        ]));
    const migrateSnapshots = (snapshots)=>snapshots.map((player, index)=>{
            const fallback = emojiByPlayerId.get(player.id) ?? PLAYER_EMOJIS[index % PLAYER_EMOJIS.length];
            return {
                ...player,
                name: extractPlayerEmoji(player.name) ?? fallback
            };
        });
    const migrateGame = (game)=>({
            ...game,
            mode: game.mode === "cricket" ? "cricket" : "zeroOne",
            players: migrateSnapshots(game.players ?? []),
            claimedBlocks: game.claimedBlocks ?? Object.fromEntries((game.players ?? []).map((player)=>[
                    player.id,
                    []
                ])),
            turns: (game.turns ?? []).map((turn)=>({
                    ...turn,
                    acquiredBlock: turn.acquiredBlock ?? null
                }))
        });
    return {
        version: 2,
        selectedMode: data1.selectedMode === "cricket" ? "cricket" : "zeroOne",
        players,
        settings: {
            ...defaultSettings,
            ...data1.settings ?? {}
        },
        selectedPlayerIds: Array.isArray(data1.selectedPlayerIds) ? data1.selectedPlayerIds : [],
        activeGame: data1.activeGame ? migrateGame(data1.activeGame) : null,
        history: data1.history.map((game)=>migrateGame(game))
    };
}
function downloadText(filename, content, type = "text/plain;charset=utf-8") {
    const blob = new Blob([
        content
    ], {
        type
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
}
function modeLabel(game) {
    return game.mode === "cricket" ? "🧱 クリケット・2〜8文字" : `🎯 ゼロワン・${game.targetScore}点`;
}
function gameToAiText(game) {
    const lines = [
        "# ゼロワンしりとり 対戦記録",
        "",
        `モード: ${game.mode === "cricket" ? "クリケット" : "ゼロワン"}`,
        `開始日時: ${formatDateTime(game.startedAt)}`,
        `終了日時: ${formatDateTime(game.endedAt)}`,
        ...game.mode === "cricket" ? [
            "獲得対象: 2・3・4・5・6・7・8文字"
        ] : [
            `目標点: ${game.targetScore}点`,
            `最低文字数: ${game.minimumCharacters > 0 ? `${game.minimumCharacters}文字` : "制限なし"}`
        ],
        `制限時間: ${game.timerEnabled ? `${game.turnLimitSeconds}秒` : "なし"}`,
        `勝者: ${game.players.find((player)=>player.id === game.winnerId)?.name ?? "途中終了"}`,
        "※単語そのものは記録していません。文字数と回答時間のみの記録です。",
        "",
        "## プレイヤー別集計"
    ];
    for (const player of game.players){
        const turns = game.turns.filter((turn)=>turn.playerId === player.id);
        const scored = turns.filter((turn)=>turn.result === "scored");
        const counts = scored.map((turn)=>turn.characterCount);
        const average = counts.length ? counts.reduce((sum, value)=>sum + value, 0) / counts.length : 0;
        const responseAverage = turns.length ? turns.reduce((sum, turn)=>sum + turn.responseTimeMs, 0) / turns.length : 0;
        lines.push("", `### ${player.name}${player.age !== null ? `（${player.age}歳）` : ""}`, `- 文字数: ${counts.length ? counts.join(", ") : "記録なし"}`, `- 平均文字数: ${average.toFixed(1)}`, `- 最大文字数: ${counts.length ? Math.max(...counts) : 0}`, `- 平均回答時間: ${formatDuration(responseAverage)}`, `- 時間切れ: ${turns.filter((turn)=>turn.result === "timeout").length}回`, ...game.mode === "cricket" ? [
            `- 獲得ブロック: ${(game.claimedBlocks[player.id] ?? []).join("・") || "なし"}`
        ] : [
            `- 目標通過: ${turns.filter((turn)=>turn.crossedTarget).length}回`
        ]);
    }
    lines.push("", "## ターン履歴");
    for (const turn of game.turns){
        const player = game.players.find((item)=>item.id === turn.playerId);
        lines.push(game.mode === "cricket" ? `${turn.turnNumber}. ${player?.name ?? "不明"}: ${turn.result === "timeout" ? "時間切れ" : `${turn.characterCount}文字`} / ${turn.acquiredBlock ? `${turn.acquiredBlock}文字ブロック獲得` : "獲得なし"} / 回答${formatDuration(turn.responseTimeMs)}` : `${turn.turnNumber}. ${player?.name ?? "不明"}: ${turn.result === "timeout" ? "時間切れ" : `${turn.characterCount}文字`} / ${turn.scoreBefore}→${turn.scoreAfter}点 / 回答${formatDuration(turn.responseTimeMs)}${turn.crossedTarget ? " / 目標通過・方向反転" : ""}`);
    }
    return lines.join("\n");
}
function allGamesToAiText(games) {
    return [
        "# ゼロワンしりとり 全対戦記録",
        "",
        `出力日時: ${formatDateTime(nowIso())}`,
        `対戦数: ${games.length}件`,
        "※単語そのものは記録していません。文字数・進行状況・回答時間の記録です。",
        "",
        ...games.flatMap((game, index)=>[
                `--- 対戦 ${index + 1} ---`,
                gameToAiText(game),
                ""
            ])
    ].join("\n");
}
function remainingScore(score, target) {
    return Math.abs(target - score);
}
function healthPercent(score, target) {
    return Math.min(100, Math.max(0, remainingScore(score, target) / target * 100));
}
function isFinalZone(score, target, finalZone) {
    return remainingScore(score, target) <= finalZone;
}
const advanceTurn = (game, turn)=>{
    const nextIndex = (game.currentPlayerIndex + 1) % game.players.length;
    return {
        ...game,
        turns: [
            ...game.turns,
            turn
        ],
        currentPlayerIndex: nextIndex,
        pendingCharacters: 0,
        turnStartedAt: nowIso(),
        timerRemainingMs: game.turnLimitSeconds * 1000,
        timerRunning: game.timerEnabled,
        firstInputElapsedMs: null
    };
};
const timeoutTurn = ()=>{
    setData((current)=>{
        const game = current.activeGame;
        if (!game || game.status !== "playing" || !game.timerRunning || game.timerRemainingMs > 0) return current;
        const player = game.players[game.currentPlayerIndex];
        const now = nowIso();
        const turn = {
            id: makeId(),
            turnNumber: game.turns.length + 1,
            playerId: player.id,
            characterCount: 0,
            scoreBefore: game.scores[player.id],
            scoreAfter: game.scores[player.id],
            directionBefore: game.directions[player.id],
            directionAfter: game.directions[player.id],
            crossedTarget: false,
            startedAt: game.turnStartedAt,
            answeredAt: null,
            confirmedAt: now,
            responseTimeMs: game.turnLimitSeconds * 1000,
            operationTimeMs: 0,
            result: "timeout",
            acquiredBlock: null
        };
        return {
            ...current,
            activeGame: advanceTurn({
                ...game,
                timerRunning: false
            }, turn)
        };
    });
    beep();
};
const toggleSelected = (id)=>{
    setData((current)=>{
        const selected = current.selectedPlayerIds.includes(id) ? current.selectedPlayerIds.filter((item)=>item !== id) : [
            ...current.selectedPlayerIds,
            id
        ];
        return {
            ...current,
            selectedPlayerIds: selected
        };
    });
};
const moveSelected = (id, offset)=>{
    setData((current)=>{
        const list = [
            ...current.selectedPlayerIds
        ];
        const index = list.indexOf(id);
        const next = index + offset;
        if (index < 0 || next < 0 || next >= list.length) return current;
        [list[index], list[next]] = [
            list[next],
            list[index]
        ];
        return {
            ...current,
            selectedPlayerIds: list
        };
    });
};
const startGame = ()=>{
    const selected = data.selectedPlayerIds.map((id)=>data.players.find((player)=>player.id === id)).filter((player)=>Boolean(player)).slice(0, 6);
    if (selected.length < 2) return;
    const scores = {};
    const directions = {};
    const claimedBlocks = {};
    selected.forEach((player)=>{
        scores[player.id] = 0;
        directions[player.id] = 1;
        claimedBlocks[player.id] = [];
    });
    const start = nowIso();
    const activeGame = {
        id: makeId(),
        mode: data.selectedMode,
        status: "playing",
        targetScore: data.settings.targetScore,
        minimumCharacters: data.selectedMode === "cricket" ? 0 : data.settings.minimumCharacters,
        timerEnabled: data.settings.timerEnabled,
        turnLimitSeconds: data.settings.turnLimitSeconds,
        finalZone: data.settings.finalZone,
        players: selected.map(({ id, name, age, color })=>({
                id,
                name,
                age,
                color
            })),
        currentPlayerIndex: 0,
        scores,
        directions,
        claimedBlocks,
        pendingCharacters: 0,
        turns: [],
        startedAt: start,
        endedAt: null,
        winnerId: null,
        turnStartedAt: start,
        timerRemainingMs: data.settings.turnLimitSeconds * 1000,
        timerRunning: data.settings.timerEnabled,
        firstInputElapsedMs: null
    };
    setData((current)=>({
            ...current,
            activeGame
        }));
    setScreen("game");
};
const addCharacter = ()=>{
    setData((current)=>{
        const game = current.activeGame;
        if (!game || game.status !== "playing") return current;
        const elapsed = game.firstInputElapsedMs ?? (game.timerEnabled ? game.turnLimitSeconds * 1000 - game.timerRemainingMs : Date.now() - new Date(game.turnStartedAt).getTime());
        return {
            ...current,
            activeGame: {
                ...game,
                pendingCharacters: game.pendingCharacters + 1,
                firstInputElapsedMs: elapsed
            }
        };
    });
    beep();
};
const deleteCharacter = ()=>setData((current)=>current.activeGame ? {
            ...current,
            activeGame: {
                ...current.activeGame,
                pendingCharacters: Math.max(0, current.activeGame.pendingCharacters - 1)
            }
        } : current);
const confirmTurn = ()=>{
    setData((current)=>{
        const game = current.activeGame;
        if (!game || game.status !== "playing") return current;
        if (game.pendingCharacters <= 0 || game.mode === "zeroOne" && game.pendingCharacters < game.minimumCharacters) return current;
        const player = game.players[game.currentPlayerIndex];
        const scoreBefore = game.scores[player.id];
        const directionBefore = game.directions[player.id];
        const confirmedAt = nowIso();
        const responseMs = game.timerEnabled ? Math.min(game.turnLimitSeconds * 1000, game.turnLimitSeconds * 1000 - game.timerRemainingMs) : Math.max(0, new Date(confirmedAt).getTime() - new Date(game.turnStartedAt).getTime());
        const answeredAt = confirmedAt;
        if (game.mode === "cricket") {
            const claimed = game.claimedBlocks[player.id] ?? [];
            const acquiredBlock = game.pendingCharacters >= 2 && game.pendingCharacters <= 8 && !claimed.includes(game.pendingCharacters) ? game.pendingCharacters : null;
            const nextClaimed = acquiredBlock ? [
                ...claimed,
                acquiredBlock
            ].sort((a, b)=>a - b) : claimed;
            const claimedBlocks = {
                ...game.claimedBlocks,
                [player.id]: nextClaimed
            };
            const turn = {
                id: makeId(),
                turnNumber: game.turns.length + 1,
                playerId: player.id,
                characterCount: game.pendingCharacters,
                scoreBefore,
                scoreAfter: scoreBefore,
                directionBefore,
                directionAfter: directionBefore,
                crossedTarget: false,
                startedAt: game.turnStartedAt,
                answeredAt,
                confirmedAt,
                responseTimeMs: responseMs,
                operationTimeMs: game.firstInputElapsedMs === null ? 0 : Math.max(0, responseMs - game.firstInputElapsedMs),
                result: "scored",
                acquiredBlock
            };
            if (nextClaimed.length === CRICKET_BLOCKS.length) {
                return {
                    ...current,
                    activeGame: {
                        ...game,
                        claimedBlocks,
                        turns: [
                            ...game.turns,
                            turn
                        ],
                        pendingCharacters: 0,
                        timerRunning: false,
                        status: "finished",
                        winnerId: player.id,
                        endedAt: confirmedAt
                    }
                };
            }
            return {
                ...current,
                activeGame: advanceTurn({
                    ...game,
                    claimedBlocks
                }, turn)
            };
        }
        const result = calculateMove(scoreBefore, directionBefore, game.pendingCharacters, game.targetScore);
        const turn = {
            id: makeId(),
            turnNumber: game.turns.length + 1,
            playerId: player.id,
            characterCount: game.pendingCharacters,
            scoreBefore,
            scoreAfter: result.nextScore,
            directionBefore,
            directionAfter: result.nextDirection,
            crossedTarget: result.crossedTarget,
            startedAt: game.turnStartedAt,
            answeredAt,
            confirmedAt,
            responseTimeMs: responseMs,
            operationTimeMs: game.firstInputElapsedMs === null ? 0 : Math.max(0, responseMs - game.firstInputElapsedMs),
            result: "scored",
            acquiredBlock: null
        };
        const scores = {
            ...game.scores,
            [player.id]: result.nextScore
        };
        const directions = {
            ...game.directions,
            [player.id]: result.nextDirection
        };
        if (result.won) {
            return {
                ...current,
                activeGame: {
                    ...game,
                    scores,
                    directions,
                    turns: [
                        ...game.turns,
                        turn
                    ],
                    pendingCharacters: 0,
                    timerRunning: false,
                    status: "finished",
                    winnerId: player.id,
                    endedAt: confirmedAt
                }
            };
        }
        return {
            ...current,
            activeGame: advanceTurn({
                ...game,
                scores,
                directions
            }, turn)
        };
    });
};
const undoTurn = ()=>{
    const game = data.activeGame;
    if (!game || game.turns.length === 0) return;
    if (!window.confirm("直前のターンを取り消しますか？")) return;
    setData((current)=>{
        const active = current.activeGame;
        if (!active || active.turns.length === 0) return current;
        const turn = active.turns[active.turns.length - 1];
        const playerIndex = active.players.findIndex((player)=>player.id === turn.playerId);
        const remaining = Math.max(0, active.turnLimitSeconds * 1000 - turn.responseTimeMs);
        const claimedBlocks = turn.acquiredBlock ? {
            ...active.claimedBlocks,
            [turn.playerId]: (active.claimedBlocks[turn.playerId] ?? []).filter((value)=>value !== turn.acquiredBlock)
        } : active.claimedBlocks;
        return {
            ...current,
            activeGame: {
                ...active,
                status: "playing",
                winnerId: null,
                endedAt: null,
                currentPlayerIndex: Math.max(0, playerIndex),
                scores: {
                    ...active.scores,
                    [turn.playerId]: turn.scoreBefore
                },
                directions: {
                    ...active.directions,
                    [turn.playerId]: turn.directionBefore
                },
                claimedBlocks,
                pendingCharacters: turn.result === "scored" ? turn.characterCount : 0,
                turns: active.turns.slice(0, -1),
                turnStartedAt: turn.startedAt,
                timerRemainingMs: remaining,
                timerRunning: false,
                firstInputElapsedMs: turn.result === "scored" ? turn.responseTimeMs : null
            }
        };
    });
};
const pauseGame = ()=>{
    setData((current)=>current.activeGame ? {
            ...current,
            activeGame: {
                ...current.activeGame,
                timerRunning: false
            }
        } : current);
    setScreen("home");
};
const resumeGame = ()=>{
    setData((current)=>current.activeGame && current.activeGame.status === "playing" ? {
            ...current,
            activeGame: {
                ...current.activeGame,
                timerRunning: current.activeGame.timerEnabled
            }
        } : current);
    setScreen("game");
};
const finishAndSave = ()=>{
    setData((current)=>{
        const game = current.activeGame;
        if (!game || game.status !== "finished") return current;
        const { pendingCharacters: _pending, timerRemainingMs: _remaining, timerRunning: _running, firstInputElapsedMs: _first, ...record } = game;
        void _pending;
        void _remaining;
        void _running;
        void _first;
        return {
            ...current,
            history: [
                record,
                ...current.history
            ],
            activeGame: null
        };
    });
    setScreen("home");
};
const abandonGame = ()=>{
    if (!window.confirm("進行中のゲームを終了しますか？記録には残りません。")) return;
    setData((current)=>({
            ...current,
            activeGame: null
        }));
    setScreen("home");
};
const savePlayer = (player)=>{
    setData((current)=>({
            ...current,
            players: current.players.map((item)=>item.id === player.id ? player : item)
        }));
};
const addPlayer = ()=>{
    if (data.players.length >= 12) return;
    const now = nowIso();
    const player = {
        id: makeId(),
        name: PLAYER_EMOJIS[data.players.length % PLAYER_EMOJIS.length],
        age: null,
        color: PLAYER_COLORS[data.players.length % PLAYER_COLORS.length],
        createdAt: now,
        updatedAt: now
    };
    setData((current)=>({
            ...current,
            players: [
                ...current.players,
                player
            ]
        }));
};
const deletePlayer = (id)=>{
    if (!window.confirm("このプレイヤーを削除しますか？過去の対戦記録は残ります。")) return;
    setData((current)=>({
            ...current,
            players: current.players.filter((player)=>player.id !== id),
            selectedPlayerIds: current.selectedPlayerIds.filter((playerId)=>playerId !== id)
        }));
};
const exportAllJson = ()=>{
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    downloadText(`zero-one-shiritori-${stamp}.json`, JSON.stringify(data, null, 2), "application/json");
};
const copyGame = async (game)=>{
    const text = gameToAiText(game);
    try {
        await navigator.clipboard.writeText(text);
        setCopyNotice("AI向け記録をコピーしました");
        window.setTimeout(()=>setCopyNotice(""), 2200);
    } catch  {
        downloadText("zero-one-shiritori-ai.txt", text);
    }
};
const copyAllGames = async ()=>{
    const text = allGamesToAiText(data.history);
    try {
        await navigator.clipboard.writeText(text);
        setCopyNotice("全対戦のAI向け記録をコピーしました");
        window.setTimeout(()=>setCopyNotice(""), 2200);
    } catch  {
        downloadText("zero-one-shiritori-all-ai.txt", text);
    }
};
