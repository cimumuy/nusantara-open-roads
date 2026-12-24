// The package-runner quest chain: pick a parcel up at one landmark,
// carry it across the archipelago to the next, beat the par time for a
// bonus. Five deliveries tour every island and every way of travelling.

import { QUESTS, landmarkById, dist } from "./config.js";

export class QuestChain {
  constructor() {
    this.index = 0;
    this.stage = "pickup"; // pickup -> deliver -> done
    this.elapsed = 0;
    this.coins = 0;
    this.completed = 0;
  }

  get quest() {
    return QUESTS[this.index] || null;
  }

  get target() {
    if (!this.quest) return null;
    return landmarkById(this.stage === "pickup" ? this.quest.from : this.quest.to);
  }

  get carrying() {
    return this.stage === "deliver";
  }

  title() {
    if (!this.quest) return "🏆 All parcels delivered!";
    const q = this.quest;
    const from = landmarkById(q.from), to = landmarkById(q.to);
    if (this.stage === "pickup") {
      return `Pick up ${q.parcel} at ${from.icon} ${from.name}`;
    }
    return `Deliver ${q.parcel} to ${to.icon} ${to.name}`;
  }

  subtitle(playerX, playerY) {
    if (!this.quest) {
      return "Free-roam the isles, or press R to run the chain again.";
    }
    const t = this.target;
    const metres = Math.round(dist(playerX, playerY, t.x, t.y) / 4);
    const q = this.quest;
    const clock = this.stage === "deliver"
      ? ` · ⏱ ${this.elapsed.toFixed(0)}s / par ${q.par}s`
      : "";
    return `Delivery ${this.index + 1} of ${QUESTS.length} · ${metres} m away${clock} · reward 🪙 ${q.pay}`;
  }

  // Returns an event object when the player reaches the target, else null.
  update(dt, playerX, playerY) {
    if (!this.quest) return null;
    if (this.stage === "deliver") this.elapsed += dt;
    const t = this.target;
    if (dist(playerX, playerY, t.x, t.y) > 105) return null;

    if (this.stage === "pickup") {
      this.stage = "deliver";
      this.elapsed = 0;
      return { type: "pickup", quest: this.quest };
    }
    const q = this.quest;
    const bonus = this.elapsed <= q.par
      ? Math.round(q.pay * 0.5 * (1 - this.elapsed / q.par))
      : 0;
    const earned = q.pay + bonus;
    this.coins += earned;
    this.completed += 1;
    this.index += 1;
    this.stage = this.quest ? "pickup" : "done";
    this.elapsed = 0;
    return {
      type: this.quest ? "deliver" : "finish",
      quest: q, earned, bonus, coins: this.coins,
    };
  }

  restart() {
    this.index = 0;
    this.stage = "pickup";
    this.elapsed = 0;
    this.completed = 0;
  }
}
