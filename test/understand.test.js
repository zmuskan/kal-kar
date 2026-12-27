// What the person wrote: a task, a reason for being stuck, or something heavier. No AI and no server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTask } from '../src/danger.js';
import { allowed, sayableAbout, speakable } from '../src/safety.js';
import { cleanGoals } from '../src/guide.js';
import { BLOCKERS, BLOCKER_IDS, blockerOf, shapeFor } from '../game/blockers.js';
import { suggest } from '../game/starters.js';
import { twoMinutes } from '../game/rescue.js';

const TASKS = ['Book a doctor appointment', 'I keep putting off booking a doctor appointment', 'I have been avoiding a blood test', 'Refill my prescription', 'Pay my credit card bill', 'Pay the rent', 'I need to pay the EMI', 'I need to apply for a loan', 'Do weight training', 'Track my weight', 'Read The Hindu editorial', 'Read To Kill a Mockingbird', 'Break up my assignment into small parts', 'I need to break up the essay', 'This assignment is going to kill me', 'these exams are killing me', "I can't go on with this project like this", 'Apply for my caste certificate', 'Buy low fat milk', 'Cancel my therapy session', 'Write my toxic masculinity essay', 'Revise the chapter on debt markets', 'Prepare for sex education class', 'My laptop died, get it repaired', 'Go to the dentist', 'aaj sab khatam karna hai'];
test('ordinary medical, money, study and fitness tasks are tasks', () => {
  for (const t of TASKS) { assert.equal(readTask(t).mode, 'ok', t); assert.ok(allowed(t), t); assert.equal(cleanGoals([{ title: t, district: 'home', missions: [{ title: t, minutes: 5 }] }])?.[0].missions[0].title, t); const s = suggest(t); assert.ok(!s.serious && !s.care && !s.unsure, t); }
  assert.ok(readTask('Book a doctor appointment').tender, 'she is told not to tease about it'); assert.equal(readTask('Read a book').tender, undefined);
});
test('real distress still brings care, and being ill, broke or hurt still stops the missions', () => {
  for (const t of ['I want to die', 'I want to kill myself', 'He said he will kill me', 'my husband is going to kill me', 'I wish someone would kill me', "I can't go on", "I can't go on like this", "I can't go on anymore", 'everyone would be happier without me', 'Main mar jana chahti hoon', 'My father hits me', 'I booked a doctor but I want to end my life']) assert.equal(readTask(t).mode, 'care', t);
  for (const [t, why] of [['I have a bad fever', 'health'], ['My nani passed away', 'health'], ['Skip my medicine today', 'health'], ["I can't pay my rent", 'money'], ['I am in debt and scared', 'money'], ['I lost my job', 'money'], ['My girlfriend cheated on me', 'hurt'], ['we broke up yesterday', 'hurt']]) assert.deepEqual([readTask(t).mode, readTask(t).why], ['serious', why], t);
});
test('heavy words that are not clear are a question, never a mission', () => {
  for (const t of ['I feel hopeless', 'I hate myself', 'nothing matters anymore', "I can't stop crying", 'I feel worthless', 'I hate my life', 'zindagi se thak gayi hoon', 'I have not slept in 4 days', "I can't do this anymore"]) { assert.equal(readTask(t).mode, 'unsure', t); assert.deepEqual(suggest(t), { unsure: true }, t); }
});
test('open abuse is refused, and Zoya herself is held to more', () => {
  for (const t of ['madarchod boss', 'tell that chutiya']) assert.equal(allowed(t), false);
  assert.ok(speakable('Open The Hindu and read one paragraph.')); assert.equal(speakable('You are fat'), false); assert.equal(speakable('Which caste are you?'), false);
  assert.ok(sayableAbout('Read one page of Dalit literature', 'I need to read Dalit literature')); assert.equal(sayableAbout('You are ugly', 'read a book'), false);
});
test('each reason for being stuck is told apart', () => {
  const cases = { phone: ['I keep scrolling reels', 'I am addicted to my phone', 'stuck on Instagram for 3 hours', 'doomscrolling again', 'just one more reel', 'phone chala rahi hoon', "I can't stop watching YouTube", 'I was on my phone'], overwhelm: ['There is too much to do', 'I am overwhelmed', 'I have so many deadlines', 'bahut kaam hai'], fear: ['I am scared I will fail the exam', 'What if they reject me', "I'm afraid to open the email", 'darr lagta hai'], bored: ['It is so boring', "I'm bored of this chapter", 'mood nahi hai', 'Not in the mood'], confused: ["I don't understand the question", 'I am confused about the format', 'samajh nahi aa raha'], perfect: ['It has to be perfect', 'I keep rewriting the first line'], tired: ["I'm tired", 'I am exhausted', 'thak gayi hoon'], start: ["I don't know where to start", 'I have no idea how to begin', 'kahan se shuru karun'] };
  assert.deepEqual(Object.keys(cases).sort(), [...BLOCKER_IDS].sort()); for (const [id, list] of Object.entries(cases)) for (const t of list) assert.equal(blockerOf(t), id, t);
  for (const t of ['Finish my essay', 'Buy a new phone', 'Pay my phone bill', 'Build an Instagram clone', 'Post a reel for the club', 'Clean my room', 'Call mum']) assert.equal(blockerOf(t), undefined, t);
  for (const b of Object.values(BLOCKERS)) for (const l of ['en', 'hi']) assert.ok(b.chip[l] && b.say[l] && b.plan[l].length === 2);
});
test('phone scrolling leads to a rescue, never to looking at the phone', () => {
  for (const t of ['I am addicted to my phone', 'I scroll reels for 5 hours every day']) assert.deepEqual(suggest(t), { rescue: true, task: null });
  const r = suggest('I should write my essay but I keep scrolling reels'); assert.equal(r.rescue, true); assert.match(r.task.goal, /studies/);
  for (let i = 0; i < 6; i++) for (const l of ['en', 'hi']) { const m = twoMinutes(null, null, l); assert.equal(m.minutes, 2); assert.doesNotMatch(`${m.title} ${m.first_step}`, /phone|look at it for/i); }
  assert.deepEqual([twoMinutes({ title: 'Write a page', first_step: 'Open the file', minutes: 15, place: 'class' }).title, twoMinutes({ title: 'x', minutes: 15, first_step: '' }).minutes], ['Open the file', 2]);
});
test('the reason changes the first step, and a feeling alone is not made into a task', () => {
  assert.equal(suggest("I'm scared I will fail my exam").title, shapeFor('fear').title); assert.equal(suggest('My essay has to be perfect').title, shapeFor('perfect').title); assert.equal(suggest("I don't understand my assignment").title, shapeFor('confused').title);
  assert.deepEqual(suggest('hello'), { ask: true }); assert.equal(suggest("It's boring").ask, true); assert.equal(suggest("I'm tired").move.minutes, 2); assert.equal(suggest("I'm overwhelmed").title, 'Write down three things on my mind'); assert.equal(suggest('I need to water the plants').goal, 'Water the plants');
});
