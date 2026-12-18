import { defineCollection, z } from "astro:content";
import client from "../tina/__generated__/client";

const news = defineCollection({
  loader: async () => {
    const postsResponse = await client.queries.newsConnection({filter: { published: { eq: true } }});

    // Map Tina posts to the correct format for Astro
    return postsResponse.data.newsConnection.edges
      ?.filter((post) => !!post)
      .map((post) => {
        const node = post?.node;

        return {
          ...node,
          id: node?._sys.relativePath.replace(/\.mdx?$/, ""), // Generate clean URLs
          tinaInfo: node?._sys, // Include Tina system info if needed
        };
      });
  },
  schema: z.object({
    tinaInfo: z.object({
      filename: z.string(),
      basename: z.string(),
      path: z.string(),
      relativePath: z.string(),
    }),
    published: z.boolean(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
  }),
});

const products = defineCollection({
  loader: async () => {
    const productsResponse = await client.queries.productsConnection();

    const products =
      productsResponse.data.productsConnection.edges?.flatMap((product) => {
        const node = product?.node;
        if (!node) return [];

        return [
          {
            ...node,
            id: node._sys.relativePath.replace(/\.mdx?$/, ""),
            tinaInfo: node._sys,
          },
        ];
      }) ?? [];

    return products.sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
    );
  },
  schema: z.object({
    tinaInfo: z.object({
      filename: z.string(),
      basename: z.string(),
      path: z.string(),
      relativePath: z.string(),
    }),
    productId: z.string(),
    soldOut: z.boolean().nullable().optional(),
    sortOrder: z.number(),
    name: z.string(),
    shortDescription: z.string(),
    seoTitle: z.string().nullable().optional(),
    seoDescription: z.string().nullable().optional(),
    price: z.number(),
    image: z.string(),
    body: z.any().optional(),
  }),
});

const page = defineCollection({
  loader: async () => {
    const postsResponse = await client.queries.pageConnection();

    // Map Tina posts to the correct format for Astro
    return postsResponse.data.pageConnection.edges
      ?.filter((p) => !!p)
      .map((p) => {
        const node = p?.node;

        return {
          ...node,
          id: node?._sys.relativePath.replace(/\.mdx?$/, ""), // Generate clean URLs
          tinaInfo: node?._sys, // Include Tina system info if needed
        };
      });
  },
  schema: z.object({
    tinaInfo: z.object({
      filename: z.string(),
      basename: z.string(),
      path: z.string(),
      relativePath: z.string(),
    }),
    title: z.string(),
    subtitle: z.string().nullable().optional(),
    shopAnnouncementEnabled: z.boolean().nullable().optional(),
    shopAnnouncementText: z.string().nullable().optional(),
    shopShippingOptionLabel: z.string().nullable().optional(),
    seoTitle: z.string(),
    seoDescription: z.string(),
    body: z.any(),
  }),
})
export const collections = { news, page, products };
