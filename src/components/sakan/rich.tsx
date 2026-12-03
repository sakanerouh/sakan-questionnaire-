import type { ReactNode } from "react";

type Chunks = ReactNode;

/**
 * Tags used inside the page texts (src/messages/*.json), for next-intl's t.rich:
 * <b> medium weight, <s> struck price, <i>, <bdi> a Latin name inside Arabic,
 * <free> the FREE badge, <accent> the accent phrase of a headline, <line> a headline line,
 * <muted> secondary text. Pages pass their own class names for the styled ones.
 */
export function richTags(classes: { accent?: string; free?: string; muted?: string; line?: string; bold?: string } = {}) {
  return {
    b: (chunks: Chunks) => <b className={classes.bold}>{chunks}</b>,
    s: (chunks: Chunks) => <s>{chunks}</s>,
    i: (chunks: Chunks) => <i>{chunks}</i>,
    bdi: (chunks: Chunks) => <bdi>{chunks}</bdi>,
    free: (chunks: Chunks) => <span className={classes.free}>{chunks}</span>,
    accent: (chunks: Chunks) => <em className={classes.accent}>{chunks}</em>,
    line: (chunks: Chunks) => <span className={classes.line}>{chunks}</span>,
    muted: (chunks: Chunks) => <span className={classes.muted}>{chunks}</span>,
  };
}
