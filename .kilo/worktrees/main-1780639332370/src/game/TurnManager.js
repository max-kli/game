import { SimpleAI } from './SimpleAI.js';

export class TurnManager {
  constructor(gameState) {
    this.gameState = gameState;
    this.ai = new SimpleAI(gameState);
  }

  nextDay() {
    if (this.gameState.gameOver) return;

    this.gameState.processDay();
    this.ai.takeTurn();
    this.gameState.checkVictory();
    this.gameState.notify();
  }
}
