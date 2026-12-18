import type { Collection } from "tinacms";

export const ProductsCollection: Collection = {
  name: "products",
  label: "Store Products",
  path: "src/content/products",
  format: "mdx",
  ui: {
    router({ document }) {
      return `/shop/${document._sys.filename.replace(/\.mdx?$/, "")}`;
    },
  },
  fields: [
    {
      name: "productId",
      label: "Product ID",
      type: "string",
      required: true,
      description: "Keep this ID stable so existing cart items remain valid.",
    },
    {
      name: "soldOut",
      label: "Sold out",
      type: "boolean",
      description: "Prevents this product from being added to the cart or checked out.",
      ui: {
        defaultValue: false,
      },
    },
    {
      name: "sortOrder",
      label: "Display order",
      type: "number",
      required: true,
      description: "Products with lower numbers appear first in the shop.",
    },
    {
      name: "name",
      label: "Name",
      type: "string",
      required: true,
      isTitle: true,
    },
    {
      name: "shortDescription",
      label: "Short description",
      type: "string",
      required: true,
      ui: {
        component: "textarea",
      },
    },
    {
      name: "seoTitle",
      label: "SEO title",
      type: "string",
    },
    {
      name: "seoDescription",
      label: "SEO description",
      type: "string",
      ui: {
        component: "textarea",
      },
    },
    {
      name: "price",
      label: "Price (in pence)",
      type: "number",
      required: true,
    },
    {
      name: "image",
      label: "Product image",
      type: "image",
      required: true,
    },
    {
      name: "body",
      label: "Product details",
      type: "rich-text",
      isBody: true,
      description: "Write the product details and add more images where useful.",
      templates: [
        {
          name: "VideoEmbed",
          label: "Video embed",
          fields: [
            {
              name: "videoUrl",
              label: "YouTube or Vimeo URL",
              type: "string",
              required: true,
            },
            {
              name: "title",
              label: "Video title",
              type: "string",
              required: true,
            },
          ],
        },
      ],
    },
  ],
};
