// Savi's rating rules, copied from savi-plugin: server/supabase/functions/savi/rating.ts.
// Do not edit here. Change rating.ts, then copy it again so the page and Savi agree.
export const RULES = {
  "LEVELS": {
    "1": {
      "meter": "■□□",
      "label": "Hand it to Jonathan",
      "meaning": "The document is the product of legal judgment about your situation, or something about it needs a lawyer now. Do not sign it, send it or answer it before a lawyer has looked.",
      "next": "Savi can collect the context and send Jonathan a brief now."
    },
    "2": {
      "meter": "■■□",
      "label": "Have Jonathan review it first",
      "meaning": "Have a lawyer review it before you sign it or send it. Documents like this make choices with legal consequences, or something in this one needs a second look.",
      "next": "Savi can collect the context and send Jonathan a brief asking for a review."
    },
    "3": {
      "meter": "■■■",
      "label": "Use it on your own",
      "meaning": "A routine document. People usually use documents like this without a lawyer, once every name, date and amount is right.",
      "next": "Check every name, date and amount against your own records, and fill every blank. If anything in it surprises you, or the other side changes it, ask Savi to rate it again. You can still send it to Jonathan if you would like a lawyer to look."
    }
  },
  "KIND_IDS": [
    "nda",
    "routine_consent",
    "ip_assignment",
    "standard_safe",
    "offer_letter",
    "contractor_agreement",
    "advisor_agreement",
    "equity_grant",
    "election_83b",
    "formation_documents",
    "convertible_note",
    "loan_or_promissory_note",
    "service_agreement",
    "ip_registration_or_license",
    "operating_or_founders_agreement",
    "priced_round",
    "buy_or_sell_business",
    "lease",
    "separation_or_settlement",
    "secured_loan_or_guarantee",
    "demand_or_dispute_letter",
    "court_or_government_paper",
    "other"
  ],
  "KINDS": {
    "nda": {
      "label": "Confidentiality agreement (NDA)",
      "examples": "A mutual or one-way NDA between two parties",
      "level": 3,
      "check": [
        "Each party’s exact legal name, as on its formation documents, and the same everywhere it appears",
        "Whether it is mutual or one-way, and that this matches who is sharing",
        "The purpose of sharing, in words that fit what you are actually discussing",
        "How long confidentiality lasts, and the date it starts",
        "Which state’s law it names, and the address for notices",
        "Who signs for each side, with their title"
      ]
    },
    "routine_consent": {
      "label": "Routine board or owner consent",
      "examples": "An annual consent, electing an officer or director, consenting to notices by email",
      "level": 3,
      "check": [
        "The company’s exact legal name and state, as on its certificate of formation",
        "Every director or owner who must sign, by name, matching the company’s records",
        "The names, titles and dates in each resolution",
        "Whether the bylaws or operating agreement require anything more, such as notice or a meeting",
        "Where the signed copy will be kept with the company’s records"
      ]
    },
    "ip_assignment": {
      "label": "Invention or IP assignment to the company",
      "examples": "A founder or employee assigning what they built to the company",
      "level": 3,
      "check": [
        "The person’s and the company’s exact legal names",
        "That the description or list of what is assigned covers everything they built for the company",
        "Any earlier inventions the person keeps, listed by name",
        "Whether the person worked somewhere else while building it",
        "Who signs for the company, with their title"
      ]
    },
    "standard_safe": {
      "label": "SAFE on the published standard form",
      "examples": "A post-money SAFE with only the cap, discount or MFN filled in, and no side letter",
      "level": 3,
      "check": [
        "That the text matches the published form word for word, apart from the blanks",
        "The company’s and the investor’s exact legal names, and the state of incorporation",
        "The purchase amount, valuation cap and discount, written the same way everywhere",
        "That the board has approved the SAFE, and the cap table is updated",
        "Who signs for the company, with their title"
      ]
    },
    "offer_letter": {
      "label": "Offer letter or employment agreement",
      "examples": "Hiring an employee, with or without equity",
      "level": 2
    },
    "contractor_agreement": {
      "label": "Contractor or consulting agreement",
      "examples": "Hiring a freelancer, consultant or agency",
      "level": 2
    },
    "advisor_agreement": {
      "label": "Advisor agreement",
      "examples": "An advisor paid in equity or cash",
      "level": 2
    },
    "equity_grant": {
      "label": "Stock, option or restricted stock grant",
      "examples": "Founder stock, an option grant, a stock plan, a repurchase",
      "level": 2
    },
    "election_83b": {
      "label": "83(b) election",
      "examples": "The IRS filing after receiving stock that vests. Its filing window is short",
      "level": 2
    },
    "formation_documents": {
      "label": "Formation documents",
      "examples": "A certificate of formation or incorporation, bylaws, first board consent",
      "level": 2
    },
    "convertible_note": {
      "label": "Convertible note, or a SAFE with changes",
      "examples": "Early-stage financing other than a standard SAFE",
      "level": 2
    },
    "loan_or_promissory_note": {
      "label": "Unsecured loan or promissory note",
      "examples": "A loan with no collateral and no guarantee",
      "level": 2
    },
    "service_agreement": {
      "label": "Service or supply agreement",
      "examples": "A master services agreement, statement of work, supply or customer agreement",
      "level": 2
    },
    "ip_registration_or_license": {
      "label": "Trademark or copyright filing or license",
      "examples": "A trademark or copyright application, a license, a takedown notice",
      "level": 2
    },
    "operating_or_founders_agreement": {
      "label": "Operating or founders agreement",
      "examples": "An LLC operating agreement, an agreement between co-founders",
      "level": 2
    },
    "priced_round": {
      "label": "Priced equity round",
      "examples": "A Series Seed or Series A, preferred stock",
      "level": 1
    },
    "buy_or_sell_business": {
      "label": "Buying or selling a business",
      "examples": "A letter of intent, an asset or stock purchase, a merger",
      "level": 1
    },
    "lease": {
      "label": "Commercial lease",
      "examples": "Office, retail or industrial space",
      "level": 1
    },
    "separation_or_settlement": {
      "label": "Separation or settlement",
      "examples": "A founder or employee leaving, a release, a settlement",
      "level": 1
    },
    "secured_loan_or_guarantee": {
      "label": "Secured loan or personal guarantee",
      "examples": "A loan backed by collateral, or anything you sign personally for a business debt",
      "level": 1
    },
    "demand_or_dispute_letter": {
      "label": "Demand letter or dispute",
      "examples": "A cease-and-desist, a notice of breach or default, a threat to sue",
      "level": 1
    },
    "court_or_government_paper": {
      "label": "Court paper or government notice",
      "examples": "A summons, a subpoena, a citation, an agency letter or order",
      "level": 1
    },
    "other": {
      "label": "Something else",
      "examples": "Any document that does not fit the kinds above",
      "level": 1
    }
  },
  "CONCERN_IDS": [
    "dispute",
    "deadline_passed_or_close",
    "money_already_moved",
    "changes_existing_agreement",
    "more_than_two_sides",
    "changed_or_custom_terms",
    "gaps_or_mismatches",
    "signer_unclear"
  ],
  "CONCERNS": {
    "dispute": {
      "question": "Is anyone disagreeing, threatening to sue, or represented by a lawyer on this?",
      "cap": 1,
      "why": "There is a disagreement, a threat or a lawyer on the other side."
    },
    "deadline_passed_or_close": {
      "question": "Has a date for responding or acting already passed, or does one fall in the next two weeks?",
      "cap": 1,
      "why": "A date for responding or acting has passed or is close."
    },
    "money_already_moved": {
      "question": "Has money already changed hands, or have shares already been issued, on this arrangement?",
      "cap": 1,
      "why": "Money has already moved or shares have already been issued."
    },
    "changes_existing_agreement": {
      "question": "Does it change, end or work around an agreement that already exists?",
      "cap": 1,
      "why": "It changes, ends or works around an agreement that already exists."
    },
    "more_than_two_sides": {
      "question": "Are more than two people or companies involved, with different interests?",
      "cap": 1,
      "why": "More than two people or companies with different interests are involved."
    },
    "changed_or_custom_terms": {
      "question": "Has the other side changed the usual form, or does it have terms written just for this deal?",
      "cap": 2,
      "why": "The usual form was changed, or it has terms written just for this deal."
    },
    "gaps_or_mismatches": {
      "question": "Does it have blanks, missing attachments, or names and numbers that do not match?",
      "cap": 2,
      "why": "It has blanks, missing attachments, or names and numbers that do not match.",
      "fix": "Fill every blank, attach every exhibit and schedule it mentions, and make each name and number match its source."
    },
    "signer_unclear": {
      "question": "Is it unclear who can sign it, or who the parties are?",
      "cap": 2,
      "why": "It is not clear who can sign it or who the parties are.",
      "fix": "Confirm each party’s exact legal name from its formation documents, and who has authority to sign for it."
    }
  },
  "NOT_ADVICE": "This rating comes from fixed rules about the kind of document and the answers above. It is not legal advice, and it does not say whether the terms are fair, usual or safe to sign."
};
