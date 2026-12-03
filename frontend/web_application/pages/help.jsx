import React, { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { usePageLayout } from "../src/components/layout/usePageLayout";
import HelpText from "../src/components/help/HelpText";
import HelpAnswer from "../src/components/help/HelpAnswer";
import { HELP_INTRO, PUBLISHED_FAQS } from "../src/content/help";

// --- MAIN HELP PAGE COMPONENT ---
const Help = () => {
  usePageLayout("Help", "help");

  return (
    <div className="flex-1 bg-[#eef0f4] pt-6 pb-6 px-4 sm:px-8 relative">

      {/* Introduction and safety notice */}
      <IntroSection />

      {/* Section 1: Frequently Asked Questions */}
      <FAQSection />

      {/* Section 2: Additional Resources */}
      <AdditionalResources />

      {/* Floating / Bottom Action Button */}
      <div className="flex justify-end mt-8">
        <button className="bg-[#fbcc05] hover:bg-yellow-500 text-gray-900 text-[18px] font-bold py-2 px-6 rounded-md border border-gray-800 shadow-sm transition-colors">
          Go to Support Ticket
        </button>
      </div>

    </div>
  );
};

// --- INTRODUCTION AND SAFETY NOTICE ---
const IntroSection = () => (
  <div className="mb-8 w-full lg:w-3/4">
    <p className="text-[18px] text-gray-800 mb-4">
      <HelpText text={HELP_INTRO.lead} />
    </p>
    <div
      role="note"
      aria-labelledby="help-safety-heading"
      className="flex items-start gap-2.5 rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3"
    >
      <TriangleAlert size={22} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
      <div className="text-[16px] text-red-900 leading-relaxed">
        <h2 id="help-safety-heading" className="font-bold text-[18px] mb-1">Safety</h2>
        <ul className="list-disc pl-5 space-y-1">
          {HELP_INTRO.safety.map((line) => (
            <li key={line}>
              <HelpText text={line} />
            </li>
          ))}
        </ul>
        <p className="mt-2 font-semibold">
          <HelpText text={HELP_INTRO.emergencyContact} />
        </p>
      </div>
    </div>
  </div>
);

// --- SECTION 1: FAQ COMPONENT ---
// Questions and answers come from src/content/help.js. All items are closed by default.
const FAQSection = () => {
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (id) => {
    setOpenFaq(openFaq === id ? null : id);
  };

  return (
    <div className="mb-8">
      <h2 className="text-[32px] font-bold text-gray-900 mb-4 tracking-wide">
        Frequently Asked Questions
      </h2>
      {/* Three-quarters width on desktop, full width below lg */}
      <div className="flex flex-col gap-2 w-full lg:w-3/4">
        {PUBLISHED_FAQS.map((faq) => {
          const isOpen = openFaq === faq.id;
          const panelId = `faq-panel-${faq.id}`;
          return (
            <div key={faq.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleFaq(faq.id)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full flex justify-between items-center p-4 text-left transition-colors"
              >
                <span className="text-[18px] font-bold text-gray-800">{faq.question}</span>
                <svg
                  className={`w-6 h-6 flex-shrink-0 text-gray-500 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isOpen && (
                <div id={panelId} className="px-4 pb-4 pt-0 bg-white">
                  <HelpAnswer blocks={faq.answer} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// --- SECTION 2: ADDITIONAL RESOURCES COMPONENT ---
const AdditionalResources = () => {
  const resources = [
    {
      title: "Getting Started Guide",
      description: "A step-by-step guide to help you set up and get the most out of our platform.",
      buttonText: "Read More",
      icon: (
        <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      title: "Video Tutorials Library",
      description: "Watch our comprehensive video tutorials to learn various features and workflows.",
      buttonText: "Watch Now",
      icon: (
        <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )
    },
    {
      title: "Documentation",
      description: "Access detailed technical documentation for integrating with our APIs.",
      buttonText: "Explore APIs",
      icon: (
        <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      )
    },
    {
      title: "Meet for Green Community",
      description: "Connect with other users, share insights, and find answers to common questions.",
      buttonText: "Join Community",
      icon: (
        <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      )
    }
  ];

  return (
    <div>
      <h2 className="text-[32px] font-bold text-gray-900 mb-4 tracking-wide">
        Additional Resources
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {resources.map((res, index) => (
          <div key={index} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between h-full">
            <div>
              <div className="mb-3">
                {res.icon}
              </div>
              <h3 className="text-[24px] font-bold text-gray-900 mb-2 leading-none">{res.title}</h3>
              <p className="text-[16px] text-gray-600 mb-4 leading-relaxed">
                {res.description}
              </p>
            </div>
            <div>
              <button className="bg-[#fbcc05] hover:bg-yellow-500 text-gray-900 text-[16px] font-bold py-2 px-4 rounded border border-gray-800 transition-colors w-auto">
                {res.buttonText}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Help;
