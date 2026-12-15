import { serviceGroups, serviceListLd } from "../../lib/service-groups.js";

const allGroups = () => serviceGroups({ includeExtra: true });

export default {
  eleventyComputed: {
    seo: () => ({
      title: "Электрика и кондиционеры John Deere — услуги и цены",
      description:
        "Диагностика и ремонт электрооборудования John Deere, блоков управления и мониторов. Изготовление жгутов, установка и ремонт кондиционеров.",
    }),
    serviceGroups: allGroups,
    jsonld: () => [serviceListLd(allGroups())].filter(Boolean),
  },
};
