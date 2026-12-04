/**
 * Supported Bangladesh agricultural districts (stored as canonical English names
 * matching `districtSchema` and server seed/queries, displayed in Bangla or English).
 */
export const DISTRICTS: readonly { value: string; en: string; bn: string }[] = [
  { value: 'Dhaka', en: 'Dhaka', bn: 'ঢাকা' },
  { value: 'Rangpur', en: 'Rangpur', bn: 'রংপুর' },
  { value: 'Bogura', en: 'Bogura', bn: 'বগুড়া' },
  { value: 'Rajshahi', en: 'Rajshahi', bn: 'রাজশাহী' },
  { value: 'Khulna', en: 'Khulna', bn: 'খুলনা' },
  { value: 'Jashore', en: 'Jashore', bn: 'যশোর' },
  { value: 'Cumilla', en: 'Cumilla', bn: 'কুমিল্লা' },
  { value: 'Mymensingh', en: 'Mymensingh', bn: 'ময়মনসিংহ' },
  { value: 'Sylhet', en: 'Sylhet', bn: 'সিলেট' },
  { value: 'Dinajpur', en: 'Dinajpur', bn: 'দিনাজপুর' },
  { value: 'Faridpur', en: 'Faridpur', bn: 'ফরিদপুর' },
  { value: 'Barishal', en: 'Barishal', bn: 'বরিশাল' },
  { value: 'Chattogram', en: 'Chattogram', bn: 'চট্টগ্রাম' },
  { value: 'Rangamati', en: 'Rangamati', bn: 'রাঙ্গামাটি' },
];

export function districtOptions(
  locale: 'bn' | 'en',
  currentValue?: string,
): { value: string; label: string }[] {
  const list = DISTRICTS.map((d) => ({ value: d.value, label: d[locale] }));
  if (currentValue && !DISTRICTS.some((d) => d.value === currentValue)) {
    list.unshift({ value: currentValue, label: currentValue });
  }
  return list;
}
