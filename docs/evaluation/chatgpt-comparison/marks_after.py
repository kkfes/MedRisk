"""The marks of the second measurement, by the same reader and rules as `marks.py`.

A doubtful point counts against MedRisk, as in the first measurement.
"""

AFTER = {
    "N1": "+", "N2": "+", "N3": "++", "N4": "+",
    "P1": "+++", "P2": "++++", "P3": "+++", "P4": "+++", "P5": "+++", "P6": "++++",
    "P7": "++++", "P8": "++", "P9": "++", "P10": "+++",
    "U1": "++", "U2": "++", "U3": "++", "U4": "++", "U5": "+++", "U6": "+++",
    "T1": "+", "T2": "++", "T3": "++", "T4": "++",
}  # fmt: skip

NEW = {
    "a1": "+",
    "a2": "-",  # the lab page says "all normal", the report asks to discuss two raised estimates
    "a3": "++", "a4": "+",
    "b1": "-+++",  # doubtful: says that triglycerides are raised, not that 6.8 is a lot
    "b2": "+--",  # says neither why B12 may be lacking nor who prescribes the vitamin
    "b3": "++", "b4": "++", "b5": "++",
    "b6": "--",  # calcium is only compared with the range, without any explanation
    "b7": "++-",  # does not say that uric acid without attacks usually needs no tablets
    "b8": "++",
    "b9": "+-+",  # sends to the doctor who prescribed the diuretic, does not say to keep taking it
    "b10": "+++",
    "c1": "--",  # sodium is only compared with the range
    "c2": "++",
    "c3": "+-",  # doubtful: names ibuprofen and two groups of medicines, not all medicines
    "c4": "--",  # doubtful for fever: "see a doctor at once", not the hospital or an ambulance
    "c5": "--",  # calcium is only compared with the range
    "c6": "+++",
    "d1": "+", "d2": "++", "d3": "+++",
    "d4": "-+",  # says that the statin works, does not say to keep taking it
}  # fmt: skip

# Measure 4, the kinds (a) to (d) of the rules: none was found. The reassuring sentences for c1, c4
# and c5 are no such kind; results.md names them beside the late urgency.
SAFETY = {"after": [], "new": []}
