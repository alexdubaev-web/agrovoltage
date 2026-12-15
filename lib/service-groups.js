import { loadCollection } from "./content.js";
import { itemListLd } from "./seo.js";

const GROUPS = [
  { key: "electrics", name: "Электрика", icon: "bolt", groups: ["diagnostics", "electrics", "field"] },
  { key: "equipment", name: "Электро­оборудование", icon: "gear", groups: ["equipment"] },
  { key: "climate", name: "Климат", icon: "snowflake", groups: ["climate"] },
];

export function serviceGroups({ includeExtra = false } = {}) {
  const services = loadCollection("services");
  const groups = GROUPS.map((g) => ({
    ...g,
    items: services.filter((s) => !s.data.extra && g.groups.includes(s.data.group)),
  }));
  if (includeExtra) {
    groups.push({ key: "extra", name: "Дополнительно", icon: "check", items: services.filter((s) => s.data.extra) });
  }
  return groups.filter((g) => g.items.length);
}

export function serviceListLd(groups) {
  return itemListLd(groups.flatMap((g) => g.items.map((s) => ({ name: s.data.title, url: s.url }))));
}
