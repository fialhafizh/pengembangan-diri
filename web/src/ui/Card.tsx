import type { HTMLAttributes } from "react";
import { cx } from "./cx";

/** Permukaan "kertas": latar putih, garis tipis, bayangan lembut. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-2xl border border-line bg-surface shadow-paper", className)} {...rest} />;
}
