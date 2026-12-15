export default {
  layout: "layouts/base.njk",
  eleventyComputed: {
    demoSlugs: (data) => (data.collections.products || []).filter(p => p.data.demo).map(p => p.slug),
    breadcrumbs: () => [
      { name: "Главная", url: "/" },
      { name: "Корзина", url: "/korzina/" },
    ],
  },
};
