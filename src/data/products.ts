import type { TinaMarkdownContent } from "tinacms/dist/rich-text";

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  price: number;
  soldOut: boolean;
  image: string;
  body?: TinaMarkdownContent | TinaMarkdownContent[];
}

export interface ProductContent extends Omit<Product, "id" | "slug" | "soldOut"> {
  productId: string;
  soldOut?: boolean | null;
}

export function toProduct(product: ProductContent & Pick<Product, "slug">): Product {
  const { productId, soldOut, ...details } = product;
  return {
    ...details,
    soldOut: soldOut === true,
    id: productId,
  };
}
