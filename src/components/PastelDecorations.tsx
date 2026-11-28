import React from 'react';

function CloudSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M36 74H144C159.464 74 172 61.464 172 46C172 31.693 161.268 19.893 147.417 18.211C142.33 7.452 131.384 0 118.7 0C106.271 0 95.512 7.152 90.268 17.571C85.623 14.374 79.997 12.5 73.929 12.5C58.131 12.5 45.324 25.307 45.324 41.105C45.324 42.198 45.385 43.277 45.505 44.338C30.251 45.286 18 57.951 18 73.45C18 73.634 18.002 73.817 18.006 74H36Z"
        fill="white"
        fillOpacity="0.72"
      />
    </svg>
  );
}

function StarSvg({ className, color = '#D9C5FA' }: { className?: string; color?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14 1.5L16.85 11.15L26.5 14L16.85 16.85L14 26.5L11.15 16.85L1.5 14L11.15 11.15L14 1.5Z"
        fill={color}
      />
    </svg>
  );
}

export const PastelDecorations: React.FC = () => {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Soft warm radial glow */}
      <div
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full opacity-50"
        style={{
          background: 'radial-gradient(circle, #F5EAFF 0%, rgba(253, 246, 236, 0) 70%)',
        }}
      />
      <div
        className="absolute -bottom-24 -right-20 w-[28rem] h-[28rem] rounded-full opacity-55"
        style={{
          background: 'radial-gradient(circle, #FCECF2 0%, rgba(253, 246, 236, 0) 72%)',
        }}
      />

      {/* Subtle pastel clouds */}
      <CloudSvg className="absolute top-[6%] left-[4%] w-36 sm:w-48 opacity-85 animate-cloud-slow" />
      <CloudSvg className="hidden sm:block absolute top-[14%] right-[6%] w-44 opacity-80 animate-cloud-slower" />
      <CloudSvg className="hidden md:block absolute bottom-[10%] left-[8%] w-52 opacity-75 animate-cloud-slower" />
      <CloudSvg className="hidden lg:block absolute bottom-[14%] right-[9%] w-40 opacity-80 animate-cloud-slow" />

      {/* Subtle twinkling stars */}
      <StarSvg
        className="absolute top-[11%] left-[22%] w-5 h-5 animate-twinkle"
        color="#D7C1FA"
      />
      <StarSvg
        className="absolute top-[22%] right-[19%] w-4 h-4 animate-twinkle"
        color="#F8C6D0"
      />
      <StarSvg
        className="hidden sm:block absolute bottom-[24%] left-[15%] w-4 h-4 animate-twinkle"
        color="#BFE8F7"
      />
      <StarSvg
        className="hidden sm:block absolute bottom-[20%] right-[24%] w-5 h-5 animate-twinkle"
        color="#FCE09B"
      />
      <StarSvg
        className="hidden md:block absolute top-[52%] left-[5%] w-3.5 h-3.5 animate-twinkle"
        color="#D7C1FA"
      />
      <StarSvg
        className="hidden md:block absolute top-[46%] right-[5%] w-3.5 h-3.5 animate-twinkle"
        color="#BFE8F7"
      />
    </div>
  );
};
