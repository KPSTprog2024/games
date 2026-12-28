import assert from "node:assert/strict";
import test from "node:test";
import { applyRoundScore, canStartGame, competitionRanks, judgeRound } from "../gameLogic.js";

test("judges the required lowest unique cases", () => {
  assert.deepEqual(judgeRound([{ playerIndex: 0, value: 1 }, { playerIndex: 1, value: 1 }, { playerIndex: 2, value: 3 }]), { winnerIndex: 2, winningNumber: 3 });
  assert.deepEqual(judgeRound([{ playerIndex: 0, value: 1 }, { playerIndex: 1, value: 2 }, { playerIndex: 2, value: 3 }]), { winnerIndex: 0, winningNumber: 1 });
  assert.deepEqual(judgeRound([{ playerIndex: 0, value: 1 }, { playerIndex: 1, value: 1 }, { playerIndex: 2, value: 2 }, { playerIndex: 3, value: 2 }]), { winnerIndex: null, winningNumber: null });
  assert.deepEqual(judgeRound([{ playerIndex: 0, value: 2 }, { playerIndex: 1, value: 3 }, { playerIndex: 2, value: 3 }, { playerIndex: 3, value: 5 }]), { winnerIndex: 0, winningNumber: 2 });
  assert.deepEqual(judgeRound([{ playerIndex: 0, value: 1 }, { playerIndex: 1, value: 1 }, { playerIndex: 2, value: 4 }, { playerIndex: 3, value: 7 }, { playerIndex: 4, value: 7 }]), { winnerIndex: 2, winningNumber: 4 });
});
test("excludes an ote-tsuki from unique number judging", () => assert.deepEqual(judgeRound([{ playerIndex: 0, value: 1 }, { playerIndex: 1, value: 2, ote: true }, { playerIndex: 2, value: 3 }]), { winnerIndex: 0, winningNumber: 1 }));
test("uses competition ranking and enforces the round bound", () => {
  assert.deepEqual(competitionRanks([{ index: 0, score: 10 }, { index: 1, score: 10 }, { index: 2, score: 7 }, { index: 3, score: 4 }]).map(({ index, rank }) => [index, rank]), [[0, 1], [1, 1], [2, 3], [3, 4]]);
  assert.equal(canStartGame({ playerCount: 3, maxNumber: 6, rounds: 6 }), true);
  assert.equal(canStartGame({ playerCount: 3, maxNumber: 6, rounds: 7 }), false);
});

test("applies the winning number as score exactly once when revealed", () => {
  const players = [{ score: 0, wins: 0 }, { score: 2, wins: 1 }];
  assert.deepEqual(applyRoundScore(players, { winnerIndex: 0, winningNumber: 4 }), [
    { score: 4, wins: 1 },
    { score: 2, wins: 1 },
  ]);
  assert.equal(applyRoundScore(players, { winnerIndex: null, winningNumber: null }), players);
});
