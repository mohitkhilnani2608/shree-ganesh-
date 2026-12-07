"""
Offline / Server-Side Trainer Script for R Shree Ganesh Placement Services
Trains a Scikit-Learn TF-IDF + Multinomial Naive Bayes Resume Categorizer
matching the 6 R Shree Ganesh local market categories and exports model metrics.
"""

import json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.model_selection import cross_val_score

TRAINING_DATA = [
    ("Manager", "Showroom Manager Store Manager Branch Head Team Lead daily target sales planning shop floor operations staff attendance review"),
    ("Manager", "Senior Operations Manager wholesale jeans showroom handling party dealing credit recovery vendor negotiation monthly target"),
    ("Manager", "Office Manager CA Firm Audit Manager client coordination compliance supervision reporting team handling"),
    ("Supervisor", "Godown Supervisor Dispatch Supervisor floor supervisor packing team control inward outward register checking shift management"),
    ("Supervisor", "Warehouse Supervisor store in-charge lot bale checking transport bilty VRL Navata loading verification stock audit"),
    ("Supervisor", "Showroom Floor Supervisor counter sales monitoring staff shift roster stock replenishment customer complaint handling"),
    ("Telecaller", "Telecaller outbound calling sales follow-up lead conversion customer inquiry calls WhatsApp order booking cold calling"),
    ("Telecaller", "Customer Care Telecaller payment reminder follow-up calls wholesale buyer calling Hindi Marathi English clear voice"),
    ("Telecaller", "Inside Sales Telecaller B2B client calling appointment fixing feedback calls CRM call log updating"),
    ("Helpers", "Godown Helper shop helper delivery boy packing assistant carton lifting loading unloading goods bundle arrangement"),
    ("Helpers", "Showroom Helper counter assistant stock folding garment hanger display store cleaning parcel pickup errand work"),
    ("Helpers", "Warehouse Packer Dispatch Helper courier bundle wrapping barcode pasting box taping stock room support"),
    ("Receptionist", "Receptionist Front Desk Executive visitor greeting phone call attending appointment scheduling courier register"),
    ("Receptionist", "Office Receptionist Back-Office Admin Coordinator MS Excel Word email replies attendance register guest hospitality"),
    ("Receptionist", "Clinic Showroom Front Desk Receptionist customer inquiry handling billing slip entry daily register maintenance"),
    ("Accountant", "Tally Prime Accountant GST billing GSTR-1 GSTR-3B E-Way bill TDS deduction party ledger reconciliation"),
    ("Accountant", "Chartered Accountant CA Inter audit assistant ITR income tax balance sheet finalization ROC filing"),
    ("Accountant", "Accounts & Cashier Executive bank passbook reconciliation voucher entry purchase sales register cash tally"),
]


def train_and_evaluate():
    texts = [t for _, t in TRAINING_DATA]
    labels = [c for c, _ in TRAINING_DATA]

    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), stop_words="english")),
        ("clf", MultinomialNB(alpha=0.5)),
    ])

    pipeline.fit(texts, labels)
    scores = cross_val_score(pipeline, texts, labels, cv=3)

    sample = "4 years Tally Prime GST GSTR-1 GSTR-3B billing E-Way bill party reconciliation Laxmi Road"
    pred = pipeline.predict([sample])[0]
    probs = dict(zip(pipeline.classes_, [round(float(p) * 100, 1) for p in pipeline.predict_proba([sample])[0]]))

    print(json.dumps({
        "model": "RSG-TFIDF-MultinomialNB",
        "samples": len(TRAINING_DATA),
        "cv_accuracy": round(float(scores.mean()) * 100, 2),
        "sample_prediction": pred,
        "sample_probabilities": probs,
    }, indent=2))


if __name__ == "__main__":
    train_and_evaluate()
