// Builds the element for one gallery slide.

export function buildSlide(loc, photo, index, total) {
  const slide = document.createElement('div');
  slide.className = 'slide';

  if (photo.type === 'video' && photo.src) {
    const v = document.createElement('video');
    Object.assign(v, { src: photo.src, muted: true, loop: true, autoplay: true, playsInline: true });
    slide.append(v); // removed from the page on leave, which stops it
  } else {
    const img = document.createElement('img');
    img.src = photo.src || 'placeholder.jpg';
    img.alt = '';
    slide.append(img);
    if (!photo.src) {
      const cap = document.createElement('div');
      cap.className = 'placeholder-caption';
      cap.textContent = `${loc.name} — ${index + 1} / ${total}`;
      slide.append(cap);
    }
  }
  return slide;
}
