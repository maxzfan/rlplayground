// Each chapter pairs the notation in the equation with a checkable, worked solution.
export const guide = {
  '01': [
    'Read Σ as “add up.” Start at time t. For each offset k, multiply the reward r at that time by γ raised to k. Stop before the end time T. The first term has k = 0, so its weight is 1. The total G is called the return.',
    'Keep three steps and set γ to 0.6. The delayed reward is 5 × 0.6³ = 1.08. The immediate reward stays at 2. Any discount below the tie point works.',
  ],
  '02': [
    'D is a collection of state and action pairs from an expert. πθ(a | s) is the probability that the policy with parameters θ chooses a given s. The vertical bar means “given.” The expectation E averages over demonstrations. A loss measures error, so we minimize it. The negative natural logarithm gives a large penalty to unlikely expert actions.',
    'Choose 20 turns and 0.99 accuracy. Assuming independent turns, all 20 must succeed, so multiply 0.99 by itself 20 times. About 81.8% of routes succeed. The slider represents the accuracy after training, not the loss itself.',
  ],
  '03': [
    'A logit z is an unrestricted score. The sigmoid σ(z) = 1 / (1 + exp(−z)) converts it to a probability. A gradient is the slope telling us how a small change in the score changes the objective. For an action sampled from a two-choice policy, the slope of its log probability is 1 − π(A). Multiply by the learning rate α and the advantage G − b to get the score change Δz.',
    'Use return 2 and baseline 4. The advantage is −2. At probability 0.5 and learning rate 0.4, the logit changes by −0.4. The sigmoid gives about 40.1%. A positive outcome can still fall short of expectations.',
  ],
  '04': [
    'V(s) estimates the expected return starting in state s under the current policy. The subscript t labels the current step. δ is the temporal difference error, meaning the new target minus the previous estimate. For a terminal transition, use zero for the next value.',
    'Choose reward −1 and next value 7. The target is −1 + 0.9 × 7 = 5.3. Subtract the prediction 4 to get a positive error of 1.3. The future improvement outweighs the penalty.',
  ],
  '05': [
    'At a fixed state s, μ generated the data and π is the policy we want to evaluate. The squiggle ∼ means “sampled from.” The function f assigns a number to each action. Expand the right side as a sum over actions. Each sampling probability μ cancels the denominator, leaving the desired π weight. This requires μ to be positive wherever π is positive.',
    'Choose μ = 0.3 and π = 0.6. The ratio is 2, below the cap of 3. Both estimates for the sampled action equal 2 × 2 = 4. Lower μ to 0.1 to see the cap change the result.',
  ],
  '06': [
    'Q(s,a) is an estimate for a state and action pair. A prime marks the next state or a candidate next action. The maximum selects the largest available estimate. The arrow means replace the old number. With α = 1 the target replaces it completely, while α = 0 leaves it unchanged.',
    'Choose α = 1 and γ = 0.2. The target is −1 + 0.2 × 7 = 0.4. A full update takes Q straight to 0.4. Check what happens at α = 0.5 before trying the corridor project.',
  ],
  '07': [
    'A hat denotes an estimate from data. n counts observations of an action. √n is its square root, so collecting four times as many samples halves the penalty. λ controls caution. This is a simple pessimistic scoring rule, not a statistical guarantee.',
    'Set λ = 4 and give the shortcut 16 examples. Its score is 8 − 4/4 = 7. The familiar route scores 6 − 4/10 = 5.6. More evidence can overcome the penalty.',
  ],
  '08': [
    'A ≻ B means a person prefers A over B. R is the learned score of a clip. Exponentiation makes each weight positive, then dividing by their sum converts weights to probabilities. Adding the same constant to both scores multiplies both weights by the same factor, which cancels.',
    'Set both scores to 2. Each weight is exp(2), so each gets half the total. Try 4 and 4 to verify that only the difference matters.',
  ],
  '09': [
    'π is the updated policy and π⁰ is the fixed reference. For two alternatives, odds are p divided by 1 − p. The natural logarithm turns a ratio of odds into a difference of log odds. β sets its scale and σ maps it to a probability. Direct preference optimization minimizes the negative log of that probability for the preferred answer.',
    'Use policy 0.6 and reference 0.8. The odds are 1.5 and 4. Their ratio is 0.375, below 1. With β = 1 the loss rises from log(2) to about 1.30, even though the new policy still favors A.',
  ],
  10: [
    'The complement of “at least one success” is “every attempt fails.” Each attempt fails with probability 1 − p. Independence lets us multiply those probabilities k times. This measures the chance of having a correct candidate. Selecting it requires a reliable verifier.',
    'At p = 0.2, ten tries give 1 − 0.8¹⁰ ≈ 89.3%. Eleven give about 91.4%. Eleven is the first whole number of attempts that crosses 90%.',
  ],
  11: [
    'H is the planning horizon. The sequence a runs from step 0 through H − 1. A hat means that the model predicts a quantity. Here γ = 1. The bridge starts with a cost of 2. Each later payoff of 4 is weighted by the probability of surviving to its step.',
    'Choose two steps and survival probability 0.9. The bridge yields −2 + 4 × 0.9 = 1.6 in expectation. The safe plan yields 2. A longer horizon can give the bridge time to recover its initial cost.',
  ],
  12: [
    'The bold 1 is an indicator. It returns 1 when the condition is true and 0 otherwise. The bars measure absolute distance from the landing state to goal g. ε is the largest acceptable distance. Relabeling changes the goal used to score a recorded transition.',
    'Land on tile 8 and use tolerance 1. The original target 9 is one tile away. The relabeled target 8 is zero tiles away. Both distances pass the same test.',
  ],
  13: [
    'i indexes tasks. Each has a target t and a loss equal to half the squared distance to that target. The slope of this loss is θ − t. Subtracting α times the slope gives the adapted parameter θ′. The outer objective averages the losses after adaptation.',
    'Set θ = 0 and α = 2.5. The new error is 1 − 2.5 = −1.5 times the original error. Squaring multiplies the loss by 2.25. The update overshoots both targets.',
  ],
  15: [
    'An option o is a short policy that lasts k steps. The sum collects rewards during those steps. V is the value remaining when the option ends. A payoff at that point carries k discount factors. The experiment places the whole payoff at the end.',
    'Use six steps and γ = 0.95. The long option is worth 9 × 0.95⁶ ≈ 6.62. The short one is worth 5 × 0.95 = 4.75. A patient agent prefers the larger payoff.',
  ],
  16: [
    'ξ represents a simulated condition such as load. The training distribution describes how often different loads occur. J is the average return of a policy across those conditions. Here a uniform range from 2 to b has midpoint (2 + b)/2. Predicting that midpoint minimizes average squared error.',
    'Choose training upper bound 6 and test load 2. The nominal force is exactly right and scores 10. The randomized policy chooses force 4 and scores 10 − 2² = 6. Better average performance need not win on every individual load.',
  ],
  17: [
    'v is visual evidence and ℓ is language evidence. The example gives left the score v + ℓ and right its negative. Softmax exponentiates the scores and divides each weight by the total. The subscript a selects the resulting probability for one action.',
    'Set the visual cue to 1 and language cue to −3. The scores are −2 and 2. Right gets 1 / (1 + exp(−4)), about 98.2%. Strong language evidence can outweigh vision in this model.',
  ],
  18: [
    'Pair each trial with a baseline run under the same conditions. d is the difference in their scores. The bar denotes the sample mean and s is the sample standard deviation. Divide by √n to estimate the standard error across independent pairs. The factor 1.96 gives an approximate 95% interval under a normal approximation.',
    'Keep the mean gain at 2 and choose 100 pairs. The margin is 1.96 × 10 / 10 = 1.96. The interval runs from 0.04 to 3.96. Its lower bound is positive. That finding alone does not tell you whether the gain matters in practice.',
  ],
}
