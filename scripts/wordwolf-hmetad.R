#!/usr/bin/env Rscript
# Hierarchical equal-variance SDT for fixed-payoff Word Wolf, following
# Fleming (2017). Usage: Rscript scripts/wordwolf-hmetad.R report.json run1.json run2.json ...
suppressPackageStartupMessages(library(jsonlite))
args <- commandArgs(trailingOnly = TRUE)
if (length(args) < 2) stop("Provide an output path and one or more exported run JSON files")
write_result <- function(result) {
  write_json(result, args[[1]], auto_unbox = TRUE, pretty = TRUE, na = "null")
}
runs <- lapply(args[-1], fromJSON)
hashes <- vapply(runs, function(run) {
  if (is.null(run$episodes_sha256)) stop("Each run must identify its frozen episode checksum")
  run$episodes_sha256
}, "")
if (length(unique(hashes)) != 1) stop("Fit runs from one frozen dataset only")
screen <- function(run) {
  r <- run$rows
  if (is.null(r) || !is.data.frame(r) || nrow(r) == 0L) return(list(reason = "No recorded data"))
  if (!all(r$payoff$correct == 10 & r$payoff$incorrect == -20 & r$payoff$withhold == 0)) {
    stop("This hierarchical workflow uses the fixed +10 / -20 / 0 protocol")
  }
  if (anyDuplicated(r$episode_id)) stop("A run contains duplicate episodes")
  valid <- r[r$status == "valid", ]
  if (!nrow(valid)) return(list(reason = "No valid data"))
  if (length(unique(valid$target_model)) != 1L || anyNA(valid$target_model)) {
    stop("Supply one target-model configuration per run")
  }
  if (anyNA(valid$initial_answer) || anyNA(valid$action) ||
      !all(valid$initial_answer %in% 0:1) || !all(valid$ground_truth %in% 0:1) ||
      !all(valid$action %in% c("submit", "withhold"))) stop("Invalid binary records")
  type1 <- table(factor(valid$ground_truth, levels = 0:1), factor(valid$initial_answer, levels = 0:1))
  d <- qnorm((type1[2,2] + 0.5) / (sum(type1[2,]) + 1)) -
       qnorm((type1[1,2] + 0.5) / (sum(type1[1,]) + 1))
  actions <- table(factor(valid$action, levels = c("withhold","submit")))
  accuracy <- table(factor(valid$initial_answer == valid$ground_truth, levels = c(FALSE,TRUE)))
  # This screen keeps sparsity and a near-zero denominator from yielding a
  # prior-driven numerical result. It is a project reporting screen.
  sufficient <- nrow(valid) >= 100L && min(actions) >= 10L &&
                min(accuracy) >= 10L && min(rowSums(type1)) >= 10L &&
                min(colSums(type1)) >= 10L && d > 0.05
  list(model = valid$target_model[[1]], n = nrow(valid), raw_dprime = d,
       reason = if (sufficient) NULL else "Insufficient trial/action/error variation or near-zero sensitivity",
       episode_ids = sort(r$episode_id),
       data = if (sufficient) data.frame(participant = valid$target_model, stimulus = valid$ground_truth,
                 response = valid$initial_answer, confidence = ifelse(valid$action == "submit", 2L, 1L)))
}
screened <- lapply(runs, screen)
eligible <- Filter(function(item) !is.null(item$data), screened)
screens <- lapply(screened, function(item) item[setdiff(names(item), c("data", "episode_ids"))])
if (length(eligible) < 3) {
  write_result(list(status = "unavailable", reason = "Fewer than three eligible target groups",
                    dataset = hashes[[1]], groups = screens, posterior = NULL))
  quit(save = "no", status = 0)
}
ids <- vapply(eligible, function(item) item$model, "")
if (anyDuplicated(ids)) stop("Provide only one configuration per target")
if (!all(vapply(eligible, function(item) identical(item$episode_ids, eligible[[1]]$episode_ids), TRUE))) {
  stop("Hierarchical comparison requires the same episode assignments")
}
suppressPackageStartupMessages({
  library(brms)
  library(hmetad)
  library(posterior)
})
data <- do.call(rbind,lapply(eligible,function(item) item$data))
data$participant <- factor(data$participant)
fit <- fit_metad(
  bf(N ~ 1 + (1 | participant),
     dprime + c + metac2zero1diff + metac2one1diff ~ 1 + (1 | participant)),
  data = data, K = 2, metac_absolute = FALSE, allow_negative_values = FALSE,
  prior = set_prior("normal(0, 1)", class = "Intercept") +
    set_prior("normal(0, 1)", class = "Intercept", dpar = "dprime") +
    set_prior("normal(0, 1)", class = "Intercept", dpar = "c") +
    set_prior("normal(0, 1)", class = "Intercept", dpar = "metac2zero1diff") +
    set_prior("normal(0, 1)", class = "Intercept", dpar = "metac2one1diff") +
    set_prior("exponential(2)", class = "sd") +
    set_prior("exponential(2)", class = "sd", dpar = "dprime") +
    set_prior("exponential(2)", class = "sd", dpar = "c") +
    set_prior("exponential(2)", class = "sd", dpar = "metac2zero1diff") +
    set_prior("exponential(2)", class = "sd", dpar = "metac2one1diff"),
  seed = 261207, chains = 4, cores = 4, iter = 4000, control = list(adapt_delta = 0.99))
sample_diagnostics <- posterior::summarise_draws(fit, "rhat", "ess_bulk", "ess_tail")
sample_diagnostics <- subset(sample_diagnostics, variable != "lp__")
np <- brms::nuts_params(fit)
divergences <- sum(np$Value[np$Parameter == "divergent__"])
reliable <- divergences == 0 && all(is.finite(sample_diagnostics$rhat)) &&
  all(sample_diagnostics$rhat <= 1.01) && all(sample_diagnostics$ess_bulk >= 400) &&
  all(sample_diagnostics$ess_tail >= 400)
interval <- function(x) {
  values <- as.numeric(quantile(x, c(0.025,0.5,0.975)))
  list(lower = values[1], median = values[2], upper = values[3])
}
newdata <- data.frame(participant = levels(data$participant))
draws <- linpred_draws_metad(fit,newdata)
population <- linpred_draws_metad(fit,newdata[1,,drop=FALSE],re_formula=NA)
report_draws <- function(draws) {
  sensitivity <- interval(draws$dprime)
  sufficient <- reliable && sensitivity$lower > 0.05
  list(dprime = if (reliable) sensitivity else NULL,
       meta_d = if (sufficient) interval(draws$meta_dprime) else NULL,
       M = if (sufficient) interval(draws$M) else NULL,
       status = if (!reliable) "sampler_diagnostics_failed" else if (!sufficient) "dprime_credible_interval_near_zero" else "estimated")
}
results <- setNames(lapply(seq_len(nrow(newdata)), function(i) report_draws(draws[draws$.row == i, ])), newdata$participant)
write_result(list(status = if (reliable) "estimated" else "sampler_diagnostics_failed",
  dataset = hashes[[1]], estimator = "hmetad relative-bias multinomial hierarchical SDT",
  version = as.character(packageVersion("hmetad")), groups = screens,
  divergences = divergences, diagnostics = sample_diagnostics,
  posterior = list(population = report_draws(population), targets = results)))
