// What you can ask for at a counter, in one place, so the tills, the dhaba and the city directory all say the same.
// GOODS: what is on offer, what the keeper says, which needs it answers, and what you carry home. Nothing costs money.
export const GOODS = {
  kirana: [['Rice, dal and masala', 'Aadha kilo dal, chawal, haldi. Khichdi banegi mast.', { fun: .05 }, 'staples'], ['Milk and biscuits', 'Biscuit chai ke saath. Akele nahi.', { fun: .05 }, 'biscuits'], ['A cold drink', 'Yahin pee lo, bottle wapas chahiye.', { thirst: .35, fun: .05 }]],
  cafe: [['Filter coffee', 'Four minutes. Sit, I\u2019ll call you.', { fun: .05 }, 'coffee'], ['Cold coffee', 'Extra ice, no judgement.', { fun: .05 }, 'coffee'], ['A slice of cake', 'Last piece. It was waiting for you.', { hunger: .3, fun: .1 }]],
};
export const FOOD = { dhaba: [['Masala dosa', 'dosa'], ['Thali', 'thali'], ['Poha', 'bowl'], ['Rajma chawal', 'thali'], ['Filter coffee', 'cup'], ['Lassi', 'cup']] };
