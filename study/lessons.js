import { slides } from './links.js'
export const units = [
  'Foundations',
  'Learning from experience',
  'Feedback & language',
  'Planning & adaptation',
  'Robotics & research',
]
export const lessons = []
function add(
  unit,
  short,
  title,
  intro,
  concept,
  formula,
  meaning,
  example,
  inputs,
  outputs,
  code,
  goal,
  passes,
  question,
  answers,
  correct,
  why,
) {
  const i = lessons.length
  lessons.push({
    unit,
    short,
    title,
    intro,
    concept,
    formula,
    meaning,
    example,
    inputs,
    outputs,
    code,
    goal,
    passes,
    question,
    answers,
    correct,
    why,
    slide: slides[i],
    number: slides[i].split('/').pop().slice(0, 2),
  })
}
const tex = String.raw
add(
  0,
  'States & rewards',
  'How much is a future reward worth?',
  'Your bot can collect 2 points now or travel farther for 5. The better route depends on how much it values the future.',
  'An agent observes a state, chooses an action and receives a reward. In a Markov decision process (MDP), the current state and action determine the distribution of the next state and reward. A policy tells the agent how to act in each state. Its objective is the expected sum of discounted rewards.',
  tex`G_t=\sum_{k=0}^{T-t-1}\gamma^k r_{t+k}`,
  'The return G adds up rewards from step t onward. The discount factor γ is between 0 and 1. A reward arriving now has weight 1. Each extra step multiplies its weight by γ. Both routes end as soon as you collect the prize.',
  'At γ = 0.8, waiting three extra steps makes 5 points worth 5 × 0.8³ = 2.56. That beats 2 today. At γ = 0.6 the same prize is worth just 1.08. For three steps the routes tie when γ = (2/5)⅓ ≈ 0.737.',
  [
    ['Discount factor γ', 0, 1, 0.01, 0.8, 'gamma'],
    ['Extra steps', 1, 8, 1, 3, 'steps'],
  ],
  ['Take now', 'Wait'],
  `def solve(gamma, steps):
    now = 2
    later = 5 * gamma ** steps
    return now, later`,
  'Make the immediate reward win, but keep the wait at three steps.',
  (x, y, [a, b]) => y === 3 && a > b,
  'If γ is 1 and waiting costs nothing, which route wins?',
  ['2 now', '5 later', 'They tie'],
  1,
  'With no discount, timing has no effect. The larger reward wins.',
)
add(
  0,
  'Imitation learning',
  'Can a bot learn just by watching?',
  'An expert demonstrated which way to turn. How often will a robot reach the end if it tries to copy every turn?',
  'Behavior cloning fits a policy to expert state–action pairs using supervised learning. With a neural policy, the loss is the negative log probability of the demonstrated action. A small per-step error can send the learner into states missing from the demonstrations.',
  tex`\mathcal L_{BC}=-\mathbb E_{(s,a)\sim D}[\log\pi_\theta(a\mid s)]`,
  'Here each of H turns must be correct. If the conditional chance of choosing correctly at every surviving turn is p, the probability of making it through is pᴴ. The bars show full-route success and failure, in percent.',
  'At 95% accuracy, 20 turns yield only about 36% success. This simple product ignores recovery. DAgger addresses distribution shift by asking an expert to label states the learner actually visits.',
  [
    ['Correct turn probability', 0.7, 1, 0.01, 0.95, 'p'],
    ['Turns', 1, 60, 1, 20, 'horizon'],
  ],
  ['All correct %', 'Failed %'],
  `def solve(p, horizon):
    success = p ** horizon
    return 100*success, 100*(1-success)`,
  'Finish at least 80% of routes with 20 turns or more.',
  (x, y, [a]) => a >= 80 && y >= 20,
  'Which data would best teach recovery after a wrong turn?',
  [
    'More identical perfect runs',
    'Expert actions from off-route states',
    'Higher rewards at the exit',
  ],
  1,
  'The learner needs labels where its own mistakes take it. Behavior cloning alone never uses a terminal reward.',
)
add(
  1,
  'Policy gradients',
  'How does a reward change a choice?',
  'Imagine a policy choosing between two doors. Door A was sampled. Use one REINFORCE update to change its probability.',
  'A neural network often produces logits, raw scores converted into probabilities. For a binary choice with one trainable logit z, the probability of A is σ(z). We want to increase expected return, even though sampling a door is not differentiable.',
  tex`\Delta z=\alpha(G-b)\,(1-\pi_\theta(A))`,
  'The derivative of log σ(z) is 1 − σ(z). Multiply that score by the learning rate α and the sampled return minus a baseline b. Then add the result to z. The lab starts at z = 0 and uses α = 0.4.',
  'A return of 3 with baseline 1 gives Δz = 0.4. The probability rises from 50% to 59.87%. A baseline independent of the sampled action leaves the expected gradient unchanged but can reduce its variance.',
  [
    ['Return G', -5, 10, 1, 3, 'reward'],
    ['Baseline b', -5, 10, 1, 1, 'baseline'],
  ],
  ['Before %', 'After %'],
  `from math import exp

def solve(reward, baseline):
    dz = 0.4 * (reward - baseline) * 0.5
    p = 1 / (1 + exp(-dz))
    return 50, 100 * p`,
  'Use a positive return and still make A less likely.',
  (x, y, [a, b]) => x > 0 && a > b,
  'Why can a positive reward reduce the probability of A?',
  [
    'The action did worse than expected',
    'The learning rate must be negative',
    'The policy cannot learn from positive rewards',
  ],
  0,
  'A sampled outcome below the baseline gives a negative advantage.',
)
add(
  1,
  'Actor–critic',
  'Was that move better than expected?',
  'The actor picks a move. The critic estimates what happens next. One prediction error gives them both a learning signal.',
  'Instead of waiting for a complete episode, bootstrap from a value estimate. V(s) predicts the expected return under the current policy. A one-step target replaces just the first part of this prediction with an observed reward.',
  tex`\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)`,
  'The lab fixes V(s) at 4 and γ at 0.9. The gap between target and prediction is the temporal-difference error. A positive gap supports the sampled action. The critic also moves its estimate toward the target.',
  'With r = 1 and next value 5 the target is 5.5 and the error is +1.5. If the next state is terminal, its future value is zero. Bootstrapping reduces waiting but can introduce bias from a poor critic.',
  [
    ['Reward', -4, 8, 0.5, 1, 'r'],
    ['Next state value', 0, 10, 0.5, 5, 'next_v'],
  ],
  ['Prediction', 'TD target'],
  `def solve(r, next_v):
    prediction = 4
    target = r + 0.9 * next_v
    return prediction, target`,
  'Take an immediate penalty while keeping the TD error positive.',
  (x, y, [a, b]) => x < 0 && b > a,
  'At a terminal state, what should the future term contribute?',
  ['The last value prediction', 'One more reward', 'Zero'],
  2,
  'A terminal transition has no subsequent rewards. A time limit on an ongoing process needs separate treatment.',
)
add(
  1,
  'Off-policy learning',
  'Can you trust an old replay?',
  'A past policy sampled a useful action. The current policy chooses it more often. How much should that sample count?',
  'Replay data comes from a behavior policy μ. If we want an expectation over actions from another policy π at the same state, multiply each sample by its likelihood ratio. This requires coverage wherever π assigns probability.',
  tex`\mathbb E_{a\sim\pi}[f(a)]=\mathbb E_{a\sim\mu}\!\left[\frac{\pi(a\mid s)}{\mu(a\mid s)}f(a)\right]`,
  'One action has advantage 2. Compare the raw weighted contribution with a capped version that limits the ratio to 3. This isolates the action correction at one state. Off-policy actor–critic methods also have to contend with a changed state distribution.',
  'If μ assigns 0.1 and π assigns 0.6, the weight is 6. This sample contributes 12 before clipping and 6 after. Rare actions can dominate an estimate. Clipping controls large weights at the cost of bias.',
  [
    ['Behavior probability μ', 0.01, 1, 0.01, 0.1, 'mu'],
    ['Target probability π', 0, 1, 0.01, 0.6, 'pi'],
  ],
  ['Raw weight × 2', 'Capped × 2'],
  `def solve(mu, pi):
    ratio = pi / mu
    return 2 * ratio, 2 * min(3, ratio)`,
  'Keep the target probability above 0.5 and avoid clipping.',
  (x, y, [a, b]) => y > 0.5 && Math.abs(a - b) < 0.0001,
  'What if the behavior policy never takes an action π needs?',
  [
    'Set the weight to one',
    'That contribution cannot be estimated from these samples',
    'Collect fewer samples',
  ],
  1,
  'Division by zero exposes a coverage failure. No weighting creates observations of missing actions.',
)
add(
  1,
  'Q-learning',
  'How does a good move earn credit?',
  'A bot learns that a corridor leads to a prize. Update the value of entering the corridor using the best next move.',
  'Q(s,a) predicts the discounted return of taking action a and continuing from there. Q-learning uses the highest estimated next value, even when exploration took another action. This is the update behind the 3D sandbox.',
  tex`Q\leftarrow Q+\alpha\left[r+\gamma\max_{a'}Q(s',a')-Q\right]`,
  'The old estimate is 2 and the reward is −1. The next actions are worth 3 and 7. Discount the larger estimate and mix the target into Q at rate α. In a terminal state the target is simply the immediate reward.',
  'At γ = 0.9 the target is 5.3. With α = 0.5 the new value is 3.65. A deep Q-network replaces a table with a network. A slowly refreshed target network and replay buffer help stabilize training.',
  [
    ['Learning rate α', 0, 1, 0.01, 0.5, 'alpha'],
    ['Discount γ', 0, 1, 0.01, 0.9, 'gamma'],
  ],
  ['Old Q', 'Updated Q'],
  `def solve(alpha, gamma):
    q = 2
    target = -1 + gamma * max(3, 7)
    new_q = q + alpha * (target - q)
    return q, new_q`,
  'Lower the estimate below 1 in one update.',
  (x, y, [a, b]) => b < 1,
  'Which next action sets the Q-learning target?',
  [
    'The highest estimated one',
    'Always the sampled one',
    'The least visited one',
  ],
  0,
  'The max operator is what makes this a greedy target, independent of the action actually sampled.',
)

add(
  1,
  'Offline RL',
  'Would you trust an unseen shortcut?',
  'An agent must choose using a fixed log. The route with the biggest estimated payoff has almost no observations.',
  'Offline RL optimizes a policy without asking the environment for more data. Maximization can exploit accidental overestimates of unfamiliar actions. One response is pessimism, assigning lower values to uncertain choices.',
  tex`Q_{\rm low}(a)=\hat Q(a)-\frac{\lambda}{\sqrt{n(a)}}`,
  'Compare a familiar route worth 6 with 100 observations and a shortcut worth 8 with n observations. The penalty is a simple uncertainty heuristic. It illustrates conservative selection, not a calibrated confidence interval or a full offline algorithm.',
  'With λ = 4 and a single shortcut observation the adjusted values are 5.6 and 4. More samples shrink the penalty. Unlike an exploration bonus, the penalty discourages uncertainty because deployment gives no chance to learn before acting.',
  [
    ['Penalty λ', 0, 10, 0.1, 4, 'penalty'],
    ['Shortcut samples', 1, 100, 1, 1, 'count'],
  ],
  ['Familiar', 'Shortcut'],
  `from math import sqrt

def solve(penalty, count):
    known = 6 - penalty / sqrt(100)
    shortcut = 8 - penalty / sqrt(count)
    return known, shortcut`,
  'Keep the penalty at least 4 and make the shortcut win.',
  (x, y, [a, b]) => x >= 4 && b > a,
  'Why might maximizing an offline value estimate be risky?',
  [
    'Every logged action is optimal',
    'Unseen actions always have zero value',
    'The model may overestimate actions it rarely saw',
  ],
  2,
  'A fixed dataset cannot provide corrective feedback for a new action during training.',
)
add(
  2,
  'Reward learning',
  'Can comparisons teach a reward?',
  'A human prefers one short clip to another. Fit a score that explains the preference without asking for a numeric grade.',
  'A reward model can sum per-step rewards into a clip score. In a Bradley–Terry comparison the probability of choosing A is the logistic function of the score difference. Human choices are observations, not guarantees.',
  tex`P(A\succ B)=\frac{e^{R_A}}{e^{R_A}+e^{R_B}}`,
  'The bars are complementary probabilities. Increasing both scores by the same amount leaves their difference unchanged. Training can minimize negative log likelihood on a dataset of pairs.',
  'For scores 2 and 1 the model predicts A about 73% of the time. If A was chosen, the loss is −log(0.731) ≈ 0.313. Large preferences on the training pairs alone do not establish performance on new clips.',
  [
    ['Clip A score', -5, 5, 0.1, 2, 'a'],
    ['Clip B score', -5, 5, 0.1, 1, 'b'],
  ],
  ['Prefer A %', 'Prefer B %'],
  `from math import exp

def solve(a, b):
    p = 1 / (1 + exp(b - a))
    return p * 100, (1-p) * 100`,
  'Make both scores positive with exactly even odds.',
  (x, y, [a]) => x > 0 && y > 0 && Math.abs(a - 50) < 0.001,
  'Which change leaves the probability unchanged?',
  ['Double A alone', 'Add 5 to both scores', 'Multiply both scores by 10'],
  1,
  'Equal shifts cancel in the score difference.',
)
add(
  2,
  'Preference tuning',
  'Which answer gained more support?',
  'An annotator prefers completion A. Compare the policy’s odds for A against the odds from a frozen reference model.',
  'Direct preference optimization uses labeled pairs to train a policy directly. On a two-answer problem, all the information we need is the log odds under the policy and the reference. The training signal depends on their difference.',
  tex`\mathcal L_{\rm DPO}=-\log\sigma\!\left(\beta\log\frac{\pi_A/\pi_B}{\pi^0_A/\pi^0_B}\right)`,
  'π⁰ is the reference. Set β = 1. We compare the loss at the reference with the loss at the proposed policy. Smaller is better. Real completions use sums of conditional token log probabilities.',
  'When both policies give A the same odds, the margin is zero and the loss is log 2. If the reference prefers A even more strongly than the policy does, the loss exceeds log 2 even when the policy prefers A to B.',
  [
    ['Policy P(A)', 0.01, 0.99, 0.01, 0.7, 'policy'],
    ['Reference P(A)', 0.01, 0.99, 0.01, 0.5, 'reference'],
  ],
  ['Initial loss', 'New loss'],
  `from math import log, exp

def solve(policy, reference):
    def odds(p):
        return p / (1-p)
    margin = log(odds(policy)/odds(reference))
    return log(2), log(1 + exp(-margin))`,
  'Make A the policy favorite while increasing loss.',
  (x, y, [a, b]) => x > 0.5 && b > a,
  'What happens if the new odds equal the reference odds?',
  ['The loss is log 2', 'The loss is zero', 'The loss is infinite'],
  0,
  'The implicit reward margin is zero. The pair has predicted probability one half.',
)
add(
  2,
  'Reasoning & verification',
  'How many attempts are enough?',
  'A model can generate several candidate solutions. An exact verifier accepts any correct one. What does another attempt buy you?',
  'Verifiable tasks supply a binary reward for correct output. At inference time we can spend more compute sampling candidates. This experiment isolates sampling and selection, without changing the model weights.',
  tex`P(\text{any success})=1-(1-p)^k`,
  'Each independent attempt succeeds with probability p. All k attempts must fail for the verifier to find nothing. The second bar gives the probability of at least one correct candidate.',
  'If p = 0.2 then 4 attempts give 59.04%. The fifth adds only 8.19 percentage points. Shared failure modes can make attempts correlated, and a weak verifier can accept a wrong candidate.',
  [
    ['Single attempt p', 0.01, 0.9, 0.01, 0.2, 'p'],
    ['Attempts k', 1, 32, 1, 4, 'k'],
  ],
  ['One try %', 'Best of k %'],
  `def solve(p, k):
    all_wrong = (1-p) ** k
    return 100*p, 100*(1-all_wrong)`,
  'Reach 90% success with at most 20% per try.',
  (x, y, [a, b]) => x <= 0.2 && b >= 90,
  'What if every attempt always repeats the same answer?',
  [
    'More attempts guarantee success',
    'The success probability stays at p',
    'The verifier learns a policy',
  ],
  1,
  'Perfectly correlated attempts provide no new candidate.',
)
add(
  3,
  'Model-based RL',
  'How far should a robot plan ahead?',
  'A robot predicts the outcome of two plans before moving. One pays a little each step. The other incurs an early cost and pays off later.',
  'A dynamics model predicts the next state and reward given the current state and action. A planner can evaluate action sequences inside this model. With model predictive control the agent executes only the first action and plans again using a real observation.',
  tex`\hat J(a_{0:H-1})=\sum_{t=0}^{H-1}\gamma^t\hat r_t`,
  'The safe plan earns 1 each step. The bridge costs 2 on the first step and earns 4 each subsequent step. Each bridge step independently has probability p of surviving to the next. A collapse ends future payouts. Here γ = 1.',
  'For H = 3 and p = 0.9 the bridge is worth −2 + 3.6 + 3.24 = 4.84. A one-step planner sees only the cost. A long horizon can amplify small errors in the model’s survival estimate.',
  [
    ['Planning horizon H', 1, 18, 1, 3, 'horizon'],
    ['Survival p', 0.35, 1, 0.01, 0.9, 'p'],
  ],
  ['Safe plan', 'Bridge'],
  `def solve(horizon, p):
    bridge = -2
    for t in range(1, horizon):
        bridge += 4 * p ** t
    return horizon, bridge`,
  'Find a horizon where the safe plan wins despite 90% survival.',
  (x, y, [a, b]) => y >= 0.9 && a > b,
  'Why replan after executing only the first action?',
  [
    'To erase the reward',
    'To remove uncertainty forever',
    'To correct the predicted state using new evidence',
  ],
  2,
  'Replanning lets the next decision react to the actual transition.',
)
add(
  3,
  'Goal conditioning',
  'Can a failure become useful data?',
  'A robot aimed for tile 9 but ended up elsewhere. Keep the same action and next state, then ask which other goal it achieved.',
  'A goal-conditioned policy receives both a state and a desired goal. Hindsight experience replay reuses a trajectory with another achieved goal, recomputing rewards and terminal flags. It requires that changing the goal does not change the physical transition.',
  tex`r(s^\prime,g)=\mathbf 1\{|s^\prime-g|\leq\epsilon\}`,
  'On this line of tiles a goal is reached within tolerance ε. Compare reward for the original goal at 9 with reward for a relabeled goal equal to the actual landing tile.',
  'Landing at 6 gives no reward at tolerance 1. Relabeling the goal as 6 yields 1. The transition remains valid, but success at 6 is not evidence of solving the original task.',
  [
    ['Landing tile', 0, 10, 1, 6, 'tile'],
    ['Tolerance ε', 0, 4, 1, 1, 'eps'],
  ],
  ['Original', 'Relabeled'],
  `def solve(tile, eps):
    def reward(goal):
        return int(abs(tile-goal) <= eps)
    return reward(9), reward(tile)`,
  'Make both goals succeed without landing exactly on tile 9.',
  (x, y, [a]) => x !== 9 && a === 1,
  'Which quantity changes during hindsight relabeling?',
  [
    'The goal and its reward',
    'The action that was actually taken',
    'The physical next state',
  ],
  0,
  'The experience is reinterpreted for another goal, preserving the transition.',
)
add(
  3,
  'Meta-RL',
  'What makes a good starting point?',
  'Two tasks need different policies. Choose an initialization that can adapt quickly to either one after a single gradient step.',
  'Meta-learning optimizes performance after adaptation. In this scalar example each task has loss one half times squared distance to its target. Task A wants −2 and task B wants +4. Both tasks are equally likely.',
  tex`\theta'_i=\theta-\alpha(\theta-t_i),\quad J=\mathbb E_i[L_i(\theta'_i)]`,
  'The first expression is the inner update. The outer objective measures the average loss after that update. The experiment compares average losses before and after adaptation.',
  'Starting at 1 gives equal distances to both targets. With α = 0.5, each error halves and squared loss falls to one quarter. A real meta-training loop optimizes the initialization over many tasks.',
  [
    ['Initialization θ', -5, 6, 0.1, 0, 'theta'],
    ['Inner rate α', 0, 2.5, 0.05, 0.5, 'alpha'],
  ],
  ['Before loss', 'After loss'],
  `def solve(theta, alpha):
    def loss(a):
        errors = [(1-a)*(theta-t) for t in (-2,4)]
        return sum(e*e for e in errors)/4
    return loss(0), loss(alpha)`,
  'Find an update that makes adaptation worse.',
  (x, y, [a, b]) => b > a,
  'Which loss shapes the meta-objective?',
  [
    'The largest reward seen ever',
    'Average loss after the task update',
    'Only the first task’s initial loss',
  ],
  1,
  'The outer objective evaluates how well the inner learner adapts.',
)

add(
  3,
  'Hierarchical RL',
  'How much time does a skill take?',
  'A high-level controller can issue a single command or delegate an entire sequence of actions. Evaluate both on the same clock.',
  'An option bundles a policy, a set of states where it can start, and a termination rule. Decisions can span different amounts of time. The high-level process is semi-Markov because the duration is part of the transition.',
  tex`Q(s,o)=\mathbb E\left[\sum_{i=0}^{k-1}\gamma^i r_i+\gamma^k V(s')\right]`,
  'Both options earn zero during execution. A short option takes one step and ends at value 5. A longer option takes k steps and ends at value 9. The continuation is discounted by the duration of each option.',
  'At γ = 0.8 and k = 4, compare 4 with 3.69. Discounting both by a single step would make the slow option look unjustifiably attractive.',
  [
    ['Duration k', 1, 12, 1, 4, 'k'],
    ['Discount γ', 0.1, 1, 0.01, 0.8, 'gamma'],
  ],
  ['Short option', 'Long option'],
  `def solve(k, gamma):
    return 5 * gamma, 9 * gamma ** k`,
  'Make the long option win despite taking at least 6 steps.',
  (x, y, [a, b]) => x >= 6 && b > a,
  'Which factor discounts continuation after k steps?',
  ['γ', 'kγ', 'γ raised to k'],
  2,
  'The skill uses k units of environment time, even though the controller chose it once.',
)
add(
  4,
  'Sim to real',
  'Will the simulation transfer?',
  'Your simulator assumes a light payload. The real robot may carry something heavier. Compare tuning for one world with tuning across several.',
  'Domain randomization samples physical parameters during training. A policy trained across these conditions can trade peak performance in one simulator for robustness. The choice of training distribution matters.',
  tex`J(\theta)=\mathbb E_{\xi\sim p_{\rm train}}[R(\pi_\theta;\xi)]`,
  'Let reward be 10 minus squared error between the chosen force and the payload. A nominal controller chooses 2. A controller trained uniformly over [2, b] chooses the mean payload. The lab tests both on the same real load.',
  'For b = 6 the randomized force is 4. At real load 5 the nominal controller earns 1 and the randomized one earns 9. At load 2 their ranking reverses. Randomization is a hypothesis about deployment.',
  [
    ['Real load', 1, 8, 0.25, 5, 'load'],
    ['Max training load b', 2, 8, 0.25, 6, 'upper'],
  ],
  ['Nominal', 'Randomized'],
  `def solve(load, upper):
    def score(force):
        return 10 - (force-load)**2
    return score(2), score((2+upper)/2)`,
  'Make nominal training win even with b at least 6.',
  (x, y, [a, b]) => y >= 6 && a > b,
  'What should guide the randomization distribution?',
  [
    'Plausible deployment variation',
    'The largest possible numerical range',
    'The number of actions',
  ],
  0,
  'Sampling irrelevant extremes can sacrifice useful precision without improving deployment.',
)
add(
  4,
  'Vision & language',
  'Can a command reverse a robot’s choice?',
  'Keep the visual scene fixed and change an instruction. See how a small learned action head can combine vision and language.',
  'A vision–language–action model conditions actions on a visual observation and text. In this toy head, the image supplies a feature v favoring the left object. The instruction supplies a signed feature ℓ. A linear head maps both to action logits.',
  tex`\pi(a\mid v,\ell)=\operatorname{softmax}([v+\ell,-v-\ell])_a`,
  'A logit is an unnormalized score. Exponentiate each logit and divide by the sum to obtain probabilities. This lab isolates action decoding. It does not train an image encoder or a language model.',
  'With v = 1, a neutral command makes the left probability 88%. A command with ℓ = −2 flips that probability to 12%. Evaluating paired commands on the same scene tests whether language affects behavior.',
  [
    ['Visual cue v', -3, 3, 0.1, 1, 'visual'],
    ['Instruction ℓ', -3, 3, 0.1, 0, 'text'],
  ],
  ['Left %', 'Right %'],
  `from math import exp

def solve(visual, text):
    z = visual + text
    left = exp(z)/(exp(z)+exp(-z))
    return 100*left, 100*(1-left)`,
  'Keep a positive visual cue and make right more than 90% likely.',
  (x, y, [a, b]) => x > 0 && b > 90,
  'How would you isolate language sensitivity?',
  [
    'Change the scene and instruction together',
    'Keep the scene fixed and vary the instruction',
    'Use one command for every scene',
  ],
  1,
  'Holding the image constant removes a major confound.',
)
add(
  4,
  'Evaluating results',
  'Is your improvement real?',
  'Training runs vary with random seeds. Compare a measured gain with the uncertainty in a paired experiment.',
  'Run two methods on matched seeds or test scenarios. Compute one difference for each independent pair. Estimate uncertainty from the spread of those differences. Decide which metric to use before looking at the results.',
  tex`\bar d\ \pm\ 1.96\frac{s_d}{\sqrt n}`,
  'The bars are endpoints of an approximate 95% confidence interval for the mean paired difference. Assume a sample standard deviation of 10 and sufficiently many independent pairs. The approximation is less reliable for small or skewed samples.',
  'With a gain of 2 over 100 pairs the interval is about [0.04, 3.96]. Quadrupling the sample size halves the margin. More seeds cannot fix tuning on the test set or a biased evaluation metric.',
  [
    ['Mean gain', -5, 6, 0.1, 2, 'gain'],
    ['Paired runs n', 30, 400, 10, 60, 'count'],
  ],
  ['Lower bound', 'Upper bound'],
  `from math import sqrt

def solve(gain, count):
    margin = 1.96 * 10 / sqrt(count)
    return gain-margin, gain+margin`,
  'Keep the gain at 2 and get the entire interval above zero.',
  (x, y, [a]) => x === 2 && a > 0,
  'How many independent pairs halve the margin of error?',
  ['Twice as many', 'Three times as many', 'Four times as many'],
  2,
  'Uncertainty scales as one over the square root of the sample size.',
)
