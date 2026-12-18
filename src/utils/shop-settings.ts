import { getCollection } from "astro:content";

export async function getShopSettings() {
  const shopPage = (await getCollection("page")).find((page) => page.id === "shop");

  const announcement = shopPage?.data.shopAnnouncementEnabled
    ? shopPage.data.shopAnnouncementText?.trim() || undefined
    : undefined;
  const shippingOptionLabel = shopPage?.data.shopShippingOptionLabel?.trim() || undefined;

  return { announcement, shippingOptionLabel };
}
