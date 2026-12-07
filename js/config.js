// Company contact settings, used by the quote form, the assistant and the map.
export const CONFIG = {
  email: 'contact@indoafric.com',
  // Quote form submissions are delivered to `email` by Web3Forms (https://web3forms.com).
  // The access key is tied to that inbox and is designed to live in public page code.
  // Until a key is set, the form opens a pre-filled email instead.
  web3formsKey: 'a48ea93a-f486-4d40-9cbe-db98fb39021b',
  phones: [
    { label: 'Conakry', display: '+224 622 93 57 56', tel: '+224622935756' },
    { label: 'India', display: '+91 99400 49123', tel: '+919940049123' }
  ],
  // Number used for "Chat on WhatsApp" links (digits only, with country code).
  whatsapp: '224622935756',
  office: { name: 'Conakry, Guinea', lat: 9.659217, lon: -13.560062 }
};
