export interface PopularDish {
  id: string;
  title: string;
  description: string;
  price: string;
  image_url: string;
  image_public_id?: string;
  is_visible: number;
  sort_order: number;
}

export interface PopularHeader {
  prefix: string;
  highlight: string;
  subtitle: string;
}

export interface GalleryItem {
  id: string;
  url: string;
  public_id?: string;
  alt_text: string;
  caption: string;
  category: string;
  aspect: string;
  is_visible: number;
  sort_order: number;
}

export interface SiteContact {
  phone: string;
  alternate_phone: string;
  email: string;
  address: string;
  maps_url: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
}

export interface SiteFooter {
  fssai_license: string;
  opening_hours: string;
  copyright_text: string;
  note: string;
}

export interface LegalPage {
  id: string;
  title: string;
  content_html: string;
  updated_at: string;
}

export interface SeoPage {
  id: string;
  page_name: string;
  title: string;
  meta_description: string;
  og_image_url: string;
  noindex: number;
}
