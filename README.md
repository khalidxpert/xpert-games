# Xpert Games

A free arcade hub by XpertCreation, for the Pi Network ecosystem — five classic games with public leaderboards. No Pi payment required to play; this is a pure engagement/retention feature.

**Status: working beta, Testnet.**

## Games included

| Game | Mode | Notes |
|---|---|---|
| 🐍 Snake | Single player | Classic grid snake, arrow keys or on-screen D-pad |
| 🧱 Tetris | **Single player + real online Multiplayer** | Multiplayer: matchmaking queue pairs two real players, both get an identical seeded piece sequence for a fair race, live opponent line-count shown, first to top out loses |
| 🏃 Platformer | Single player | Simple physics (gravity/jump), timed coin-collection level |
| 🥊 Fighter | Single player vs AI | Punch/kick with cooldowns, simple AI opponent |
| 🃏 UNO | Single player vs AI | Full standard rules - draw pile, wild cards, skip/reverse/draw2, wild draw4 |

## How the Tetris multiplayer works

1. A player taps "Find Opponent" - this calls a polling-based matchmaking endpoint.
2. When a second player also searches, both get matched: a shared room name and a shared random seed.
3. Each client runs its own Tetris board locally, but uses the *same seeded RNG* to generate the exact same sequence of falling pieces - a genuine fair race, not just cosmetic.
4. Both clients connect to the same WebSocket room (reusing PenFlow's existing Django Channels + Redis setup, the same infrastructure that powers chat - no new servers needed) and broadcast their line-clear count as they play.
5. First to top out loses; the other player wins automatically if their opponent disconnects mid-game.

## Leaderboards

Every game submits a score on game-over. A simple `/api/games/leaderboard/<game>/` endpoint returns the top 20 personal-best scores per game - no Pi payment tied to any of this, purely for bragging rights.

## Known limitations

- Fighter and UNO are single-player vs AI only - not yet extended to real online multiplayer (only Tetris has this, by design/priority).
- Platformer, Fighter, and Snake are intentionally simple (canvas-drawn shapes, not sprite art) to keep them lightweight and quick to load.
- No matchmaking skill-rating (ELO) - pairing is first-come-first-served.

## Repository layout

```
backend/games/    Django app - Score + MatchQueue models, leaderboard + matchmaking views
frontend/          React component - GamesHub (all 5 games in one file)
```

## License

MIT — see `LICENSE`.
