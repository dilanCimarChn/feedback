import { DESCUBRIR, CASOS, VALOR, EQUIPO, UNIRSE } from './ideas-tscp.js';

// Mismo repertorio que ideas-tscp.js, escrito para lectores de EE. UU.
export const ESTRUCTURA_PILAR_EN = {
  [DESCUBRIR]: ['Open with the problem your audience recognizes.', 'Explain what TSCP does with one simple example.', 'Close with a single step to learn more.'],
  [CASOS]: ['Introduce the organization and its need, with permission.', 'Show what was moved and who helped.', 'Share the confirmed result and its source.', 'Invite one action.'],
  [VALOR]: ['Describe what it is like to handle this alone.', 'Compare it with working inside the network, without overstating.', 'Offer one action.'],
  [EQUIPO]: ['Show a person or a decision behind the project.', 'Explain why it matters to the audience.', 'Tie it back to the mission.'],
  [UNIRSE]: ['State the benefit in the first line.', 'Show the steps to take part.', 'Close with a single call to action.'],
};

export const IDEAS_TSCP_EN = {
  ong: {
    [DESCUBRIR]: [
      ['What is TSCP? In under a minute', 'TSCP connects surplus goods and logistics capacity with the organizations that need them.'],
      ['How the marketplace works, step by step', 'Create an account, post what you need, and the network helps you find support.'],
      ['The Second Supply Chain: the idea behind it', 'There is a second supply chain: the one that moves unused capacity toward human needs.'],
      ['Help isn’t missing. Coordination is.', 'The problem isn’t always scarcity. Often it’s visibility and coordination.'],
      ['Four kinds of support for your nonprofit', 'Logistics, technology, training and consulting in one place.'],
      ['Just 1%: what it would change', 'If just 1% of the world’s logistics capacity went to humanitarian aid, the world would change.'],
      ['See, Assess, Match, Mobilize, Measure', 'Five steps to get the right resource to the right place.'],
    ],
    [CASOS]: [
      ['From need to delivery: a real story', 'How one specific need was met through the network.'],
      ['A nonprofit shares its experience', 'In the words of an organization that has worked with the network.'],
      ['Before and after: coordinating one shipment', 'What changed when the organization stopped handling it alone.'],
      ['The partner behind the delivery', 'Behind every delivery is a partner who offered capacity.'],
      ['One story in three numbers', 'Need, movement and result, told with confirmed data.'],
      ['What a difficult shipment taught us', 'Real obstacles also teach us how to coordinate better.'],
      ['One coalition, many organizations', 'A single contact can open the door to a whole network.'],
      ['Ask a nonprofit in the network', 'Common questions, answered by someone who has been there.'],
    ],
    [VALOR]: [
      ['Finding a provider alone vs. with a network', 'With a network, you don’t start from zero every time you need support.'],
      ['Signs your nonprofit needs logistics support', 'If every shipment turns into an emergency, it’s time to ask for help.'],
      ['Small team, big need', 'A small organization can look for specialized support too.'],
      ['What to check before joining a platform', 'Eligibility, cost, process and track record: questions worth asking.'],
      ['The hidden cost of coordinating by email', 'Time spent coordinating is time that never reaches the community.'],
      ['Get ready before the emergency', 'Coordination built ahead of time is the kind that responds on time.'],
      ['More than donations: know-how', 'Sometimes what’s missing isn’t a product, but someone who knows how to move it.'],
      ['For networks and federations', 'One partnership can bring support closer to every member organization.'],
    ],
    [EQUIPO]: [
      ['Why The Supply Chain Project exists', 'The story of one idea: connect what’s left over with what’s missing.'],
      ['Meet the team', 'The people who connect resources with organizations.'],
      ['A day coordinating the network', 'What happens between a nonprofit asking for help and someone answering.'],
      ['Who makes up the network', 'Carriers, warehouses, suppliers and professionals with one shared purpose.'],
      ['How we measure impact', 'Measuring is part of the work: what moved, where it went, and for whom.'],
    ],
    [UNIRSE]: [
      ['Join in three steps', 'Create your account, share what you need, and connect with the network.'],
      ['Post your first need', 'One small step: write down what your organization needs and by when.'],
      ['Checklist to register your nonprofit', 'Have these ready and signing up will be easier.'],
      ['Is your nonprofit eligible?', 'Check the eligibility requirements before you start.'],
      ['Three questions before you register', 'How it works, who can join and what it costs, with clear answers.'],
      ['Bring TSCP to your leadership', 'Share this with the person who makes the decision at your organization.'],
      ['Your next logistics need', 'What will you need to move in the next 90 days? Start today.'],
      ['Invite another organization', 'If you know a nonprofit that needs this, pass it along.'],
      ['What happens after you sign up', 'What to expect once your organization creates its account.'],
      ['Get your questions answered in 20 minutes', 'A short conversation with the team will tell you if the network is a fit.'],
    ],
  },
  voluntario: {
    [DESCUBRIR]: [['What TSCP is and who it helps', 'TSCP connects resources and logistics capacity with organizations that need them.'], ['Where a volunteer fits in', 'Your time and experience are resources people need too.'], ['Help isn’t missing. Coordination is.', 'Better coordination gets what already exists to the people who need it.']],
    [CASOS]: [['A volunteer shares their experience', 'How one person’s experience met a real need.'], ['From a skill to a delivery', 'How one specific skill helped solve a problem.'], ['What a few hours can change', 'One volunteer’s contribution, told with confirmed data.']],
    [VALOR]: [['Helping alone vs. with a network', 'In a network, your contribution can reach where it’s needed.'], ['Skills that are needed', 'Logistics, technology, training: different ways to contribute.'], ['Introduce TSCP to your organization', 'You can open the door for your organization to meet the network.']],
    [EQUIPO]: [['Why the project exists', 'The story of one idea: connect what’s left over with what’s missing.'], ['Meet the team', 'The people you would work with.'], ['How the work is organized', 'What happens once someone asks for support.']],
    [UNIRSE]: [['Take the first step as a volunteer', 'Tell us what you’re good at and how much time you have.'], ['Get your questions answered on a call', 'Talk with the team before you commit.'], ['Share TSCP with your organization', 'Forward this to the person who makes decisions.'], ['What happens after you write to us', 'The steps that follow your first message.']],
  },
  empresa: {
    [DESCUBRIR]: [['What TSCP is and how a company takes part', 'TSCP connects the capacity you aren’t using with organizations that need it.'], ['The Second Supply Chain', 'Your unused capacity can move help.'], ['Just 1%: what your company can offer', 'A small share of your logistics capacity can have another use.']],
    [CASOS]: [['A company shares its collaboration', 'What it offered, who it reached and which result was confirmed.'], ['From surplus to resource', 'The journey of surplus goods to an organization.'], ['The partner behind the delivery', 'One partner’s capacity made the shipment possible.']],
    [VALOR]: [['Surplus: cost or impact', 'What takes up space today can solve a need.'], ['Collaborating alone vs. with a network', 'The network helps you find who can use what you offer.'], ['Ways to contribute', 'Goods, transport, storage, technology or know-how.']],
    [EQUIPO]: [['Why the project exists', 'The story of one idea: connect what’s left over with what’s missing.'], ['Meet the team', 'The people who coordinate the collaboration.'], ['How we measure impact', 'What moved, where it went, and for whom.']],
    [UNIRSE]: [['Propose a collaboration', 'Tell us what capacity your company could offer.'], ['Book a 20-minute call', 'Go over the ways to collaborate with the team.'], ['Request the info packet', 'How it works and what it takes to participate.'], ['Your next surplus', 'Before you discard it, ask us if someone needs it.']],
  },
};
