import type { Collection } from "tinacms";

export const PageCollection: Collection = {
  name: "page",
  label: "Pages",
  path: "src/content/page",
  format: "mdx",
  ui: {
    router: ({ document }) => {
      return `/${document._sys.filename.replace(/\.mdx?$/, "")}`;
    },
  },
  fields: [
    {
      name: "seoTitle",
      type: "string",
      required: true,
    },
    {
      name: "seoDescription",
      type: "string",
      required: true,
    },
    {
      name: "title",
      type: "string",
      required: true,
    },
    {
      name: "subtitle",
      type: "string",
    },
    {
      name: "shopAnnouncementEnabled",
      label: "Show shop announcement",
      type: "boolean",
      description: "Controls whether the shop announcement is displayed.",
    },
    {
      name: "shopAnnouncementText",
      label: "Shop announcement text",
      type: "string",
      ui: {
        component: "textarea",
      },
    },
    {
      name: "shopShippingOptionLabel",
      label: "Checkout shipping option label",
      type: "string",
      description: "Text shown for the delivery option in Stripe Checkout.",
    },
    {
      name: "body",
      type: "rich-text",
      isBody: true,
      required: true,
      templates: [
        {
          name: "ButtonComponent",
          label: "Button",
          fields: [
            {
              name: "url",
              label: "Url",
              type: "string",
            },
            {
              name: "label",
              label: "Button Text",
              type: "string",
            },
          ],
        },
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
    {
      label: "Call to action",
      name: "cta",
      type: "object",
      fields: [
        {
          label: "Title",
          name: "title",
          type: "string",
          required: true,
        },
        {
          label: "Url",
          name: "url",
          type: "string",
          required: true,
        },
        {
          label: "Disclaimer",
          name: "disclaimer",
          type: "string",
        },
      ],
    },
    {
      label: "Testimonial",
      name: "testimonial",
      type: "object",
      list: true,
      ui: {
        itemProps: (item) => {
          return {
            label: item.title,
          };
        },
      },
      fields: [
        {
          label: "Title",
          name: "title",
          type: "string",
        },
        {
          type: "image",
          label: "Image",
          name: "imgSrc",
        },
        {
          label: "Url",
          name: "url",
          type: "string",
        },
      ],
    },
  ],
};
