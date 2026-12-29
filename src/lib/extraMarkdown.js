import MarkdownIt from "markdown-it";
import { httpsUrl } from "./extra.js";

// Only the renderer can emit HTML. Catalog content and raw HTML stay escaped.
const markdown = new MarkdownIt({ html: false, breaks: true, linkify: true });
markdown.validateLink = url => Boolean(httpsUrl(url));
markdown.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
  tokens[index].attrSet("target", "_blank");
  tokens[index].attrSet("rel", "noreferrer nofollow");
  return renderer.renderToken(tokens, index, options);
};

export function extraMarkdown(description) {
  return markdown.render(description);
}
