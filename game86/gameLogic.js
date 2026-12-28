/** Pure LOW ONE rules. This module intentionally knows nothing about React or storage. */
export function judgeRound(selections) {
  const valid = selections.filter((selection) => selection.value != null && !selection.ote);
  const counts = new Map();
  for (const selection of valid) counts.set(selection.value, (counts.get(selection.value) || 0) + 1);
  const candidates = valid.filter((selection) => counts.get(selection.value) === 1).sort((a, b) => a.value - b.value);
  const winner = candidates[0] || null;
  return { winnerIndex: winner ? winner.playerIndex : null, winningNumber: winner ? winner.value : null };
}

export function competitionRanks(players) {
  const ordered = [...players].sort((a, b) => b.score - a.score || a.index - b.index);
  let previousScore = null;
  let rank = 0;
  return ordered.map((player, index) => {
    if (player.score !== previousScore) rank = index + 1;
    previousScore = player.score;
    return { ...player, rank };
  });
}

export function applyRoundScore(players, result) {
  if (result.winnerIndex == null || result.winningNumber == null) return players;
  return players.map((player, index) => index === result.winnerIndex
    ? { ...player, score: player.score + result.winningNumber, wins: player.wins + 1 }
    : player);
}

export function canStartGame(settings) {
  return settings.playerCount >= 3 && settings.playerCount <= 10 && settings.maxNumber >= 1 && settings.rounds >= 3 && settings.rounds <= settings.maxNumber;
}
