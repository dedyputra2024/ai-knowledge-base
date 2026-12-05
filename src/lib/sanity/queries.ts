export const ALL_CATEGORIES_QUERY = `
  *[_type == "category"] | order(order asc) {
    _id,
    title,
    "slug": slug.current,
    icon,
    description,
    order
  }
`;

export const ALL_ARTICLES_QUERY = `
  *[_type == "docArticle" && status == "published"] | order(category->order asc, updatedAt desc) {
    _id,
    title,
    "slug": slug.current,
    summary,
    body,
    status,
    updatedAt,
    tags,
    "category": category->{
      _id,
      title,
      "slug": slug.current,
      icon,
      description,
      order
    },
    "author": author->{
      _id,
      name,
      role,
      "avatarUrl": avatar.asset->url,
      githubUrl
    }
  }
`;

export const ARTICLE_BY_SLUG_QUERY = `
  *[_type == "docArticle" && slug.current == $slug && status == "published"][0] {
    _id,
    title,
    "slug": slug.current,
    summary,
    body,
    status,
    updatedAt,
    tags,
    "category": category->{
      _id,
      title,
      "slug": slug.current,
      icon,
      description,
      order
    },
    "author": author->{
      _id,
      name,
      role,
      "avatarUrl": avatar.asset->url,
      githubUrl
    }
  }
`;

export const FAQ_SNIPPETS_QUERY = `
  *[_type == "faqSnippet"] {
    _id,
    question,
    shortAnswer,
    "relatedArticleSlug": relatedArticle->slug.current,
    "relatedArticleTitle": relatedArticle->title
  }
`;
