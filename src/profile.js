export const emptyProfile = () => ({
  photo: "",
  birthDate: "",
  phone: "",
  linkedin: "",
  portfolio: "",
  github: "",
  instagram: "",
});

const cleanUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
};

export function normalizeProfile(input) {
  const source = input && typeof input === "object" ? input : {};
  const profile = emptyProfile();
  const birthDate =
    typeof source.birthDate === "string" ? source.birthDate : "";
  profile.birthDate = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? birthDate : "";
  profile.phone =
    typeof source.phone === "string" ? source.phone.trim().slice(0, 32) : "";
  for (const key of ["linkedin", "portfolio", "github", "instagram"])
    profile[key] = cleanUrl(source[key]);
  const photo = typeof source.photo === "string" ? source.photo : "";
  profile.photo =
    photo.length <= 150_000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)
      ? photo
      : "";
  return profile;
}

export async function photoFromFile(file) {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new TypeError("image-type");
  if (file.size > 5_000_000) throw new RangeError("image-size");
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight)
      throw new TypeError("image-empty");
    const render = (size, quality) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const context = canvas.getContext("2d");
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      context.drawImage(
        image,
        (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      return canvas.toDataURL("image/jpeg", quality);
    };
    let result = render(256, 0.78);
    if (result.length > 120_000) result = render(192, 0.65);
    if (result.length > 150_000) throw new RangeError("image-size");
    return result;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
