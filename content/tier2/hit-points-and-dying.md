---
id: hit-points-and-dying
title: Hit Points, Healing and Dying
tier: 2
summary: What happens at 0 HP, how Death Saving Throws work, and how Temporary Hit Points really behave.
status: draft
---

<!-- Version: 0.1.1 | Updated: 2026-12-06 09:45 EST -->

## Hit Points

Damage lowers your **Hit Points (HP)** and healing restores them. You can't heal above your **Hit Point maximum**. A creature at **half its HP or fewer** is called **Bloodied**.

## Temporary Hit Points

Temporary HP are a **buffer** that absorbs damage before your real HP.

- They **don't stack**. If you get new Temporary HP while you still have some, choose which amount to keep.
- They aren't healing. They don't add to your HP and can't bring you up from 0.
- They last until they're used up or you finish a **Long Rest**, unless the effect that gave them says otherwise.

## Dropping to 0

When damage drops you to 0 HP:

- **Instant death:** if the leftover damage (after reaching 0) is **equal to or greater than your HP maximum**, you die outright.
- Otherwise you fall **Unconscious** and start making **Death Saving Throws**.

## Death Saving Throws

At the start of each of your turns while at 0 HP, roll a d20 with no modifiers:

| Roll | Result |
|---|---|
| 10 or higher | One success |
| 9 or lower | One failure |
| Natural 1 | **Two** failures |
| Natural 20 | You **regain 1 HP** and wake up |

**Three successes** make you **Stable**. **Three failures** mean you **die**. The successes and failures don't need to be in a row.

### Taking damage at 0 HP

- Any damage = **one failure**.
- A **Critical Hit** = **two failures**. Attacks against an Unconscious creature from within 5 feet are automatically Critical Hits.
- Damage equal to or greater than your HP maximum = **death**.

## Getting back up

- **Any healing** brings you back to consciousness with that many HP and resets your Death Saving Throws.
- **Stabilizing without healing:** a creature can take the **Help** action and make a **DC 10 Wisdom (Medicine)** check. Using a **Healer's Kit** (Utilize action, one use) stabilizes you with no check.
- A **Stable** creature stops making Death Saving Throws and stays Unconscious. It regains 1 HP after **1d4 hours** unless healed sooner.
