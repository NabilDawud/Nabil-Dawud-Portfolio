import React from "react";

/** Three short facts side by side. */
export function Pillars({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ul className="mt-10 grid grid-cols-1 gap-x-12 gap-y-7 sm:grid-cols-3 lg:mt-14">
      {items.map(({ title, text }) => (
        <li key={title}>
          <h2 className="font-display text-lg font-semibold leading-[1.4] text-champagne-bright">{title}</h2>
          <p className="mt-1.5 leading-[1.65] text-sand">{text}</p>
        </li>
      ))}
    </ul>
  );
}
