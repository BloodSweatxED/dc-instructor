// Features still in testing. Each is hidden from everyone until it is set to
// true here. Until then, ?review=1 in the address shows them.
export const RELEASED = { pictures: false, illustration: false };

export const reviewing = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('review');

export const shows = (feature, review = reviewing()) => RELEASED[feature] || review;
