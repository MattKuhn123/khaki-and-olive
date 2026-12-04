// The quartermaster's rules: which support powers you can take into a mission.
import { STATS, type PowerId } from '../data/stats'

/** Requisition a set of powers costs. */
export const reqOf = (p: PowerId[]) => p.reduce((n, k) => n + STATS.powers[k].req, 0)
/** A loadout fits the budget and the number of power slots. */
export const loadoutOk = (p: PowerId[]) => p.length <= STATS.quartermaster.maxPowers && reqOf(p) <= STATS.quartermaster.budget
