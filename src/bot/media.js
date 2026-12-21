const axios = require("axios");

const MAX_BYTES = 5 * 1024 * 1024; // WhatsApp image limit

// The poster link can be a Google Drive "share" link (a web page, not an
// image) or a direct image link. A Drive link is turned into the direct image
// address; a direct link is kept as it is, upgraded to https if needed.
exports.directImageUrl = (value) => {
  const url = String(value || "").trim().replace(/^http:\/\//i, "https://");
  if (!/^https:\/\/drive\.google\.com\//i.test(url)) return url;
  const id =
    /\/file\/d\/([\w-]+)/.exec(url)?.[1] ||
    new URL(url).searchParams.get("id");
  return id ? `https://lh3.googleusercontent.com/d/${id}` : url;
};

// WhatsApp only shows JPEG and PNG, so check the link really is one before
// sending. Without this a bad link is accepted by the API and never delivered.
exports.usableImage = async (url) => {
  if (!url?.startsWith("https://")) return false;
  try {
    const response = await axios.get(url, {
      responseType: "stream",
      timeout: 8000,
      validateStatus: () => true,
    });
    response.data.destroy();
    const type = String(response.headers["content-type"] || "");
    const size = Number(response.headers["content-length"] || 0);
    // Some file hosts label every file as a download
    const looksLikeImage =
      /^image\/(jpeg|png)/i.test(type) ||
      (/^(application\/octet-stream|binary\/octet-stream)/i.test(type) &&
        /\.(jpe?g|png)$/i.test(new URL(url).pathname));
    return response.status === 200 && looksLikeImage && size <= MAX_BYTES;
  } catch {
    return false;
  }
};
