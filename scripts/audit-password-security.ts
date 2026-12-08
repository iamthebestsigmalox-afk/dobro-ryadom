/**
 * Интеграционная проверка защиты смены пароля.
 *
 * Запуск: npx tsx scripts/audit-password-security.ts
 *
 * Скрипт создаёт временного пользователя в Supabase, проверяет защищённый
 * кулдаун, RLS/права на таблицу и функции, атомарность параллельных
 * запросов и распознавание recovery-сессии. В конце удаляет пользователя.
 */
import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { hasRecoveryAmr } from "../src/lib/auth-recovery";
import { createRecoveryToken, verifyRecoveryToken } from "../src/lib/recovery-token";

dotenv.config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

if (!url || !anonKey || !serviceKey) {
  console.error("Не заданы NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY или SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const results: Array<{ name: string; ok: boolean; detail: string }> = [];

function check(name: string, ok: boolean, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  [${detail}]` : ""}`);
}

function decodeJwt(token: string): Record<string, unknown> {
  const payload = token.split(".")[1];
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
}

function firstRow<T>(data: unknown): T | null {
  if (Array.isArray(data)) return (data[0] as T) ?? null;
  return (data as T) ?? null;
}

type ClaimRow = { allowed: boolean; retry_after_seconds: number; claim_token: string | null };

async function createUser(email: string, password: string) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message ?? "no user"}`);
  return data.user.id;
}

async function signIn(email: string, password: string) {
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error(`signIn: ${error?.message ?? "no session"}`);
  return { client, session: data.session };
}

async function claim(userId: string) {
  const { data, error } = await admin.rpc("claim_password_change", { p_user_id: userId });
  if (error) throw new Error(`claim: ${error.message}`);
  return firstRow<ClaimRow>(data);
}

async function confirm(userId: string, token: string) {
  const { error } = await admin.rpc("confirm_password_change", {
    p_user_id: userId,
    p_claim_token: token,
  });
  if (error) throw new Error(`confirm: ${error.message}`);
}

async function release(userId: string, token: string) {
  const { data, error } = await admin.rpc("release_password_change", {
    p_user_id: userId,
    p_claim_token: token,
  });
  if (error) throw new Error(`release: ${error.message}`);
  return data === true;
}

async function main() {
  const stamp = Date.now();
  const email = `audit-password-${stamp}@example.com`;
  const password = "audit-pass-1";
  const newPassword = "audit-pass-2";

  let userId = "";
  let secondUserId = "";

  try {
    userId = await createUser(email, password);
    const { client: userClient, session } = await signIn(email, password);
    const normalPayload = decodeJwt(session.access_token);
    const normalAmr = normalPayload.amr;

    check(
      "обычная сессия не содержит recovery в amr",
      !hasRecoveryAmr(normalAmr),
      JSON.stringify(normalAmr ?? null),
    );
    check(
      "обычная сессия не проходит guard reset-режима",
      hasRecoveryAmr(normalAmr) === false,
    );

    // --- Прямой доступ к защищённой таблице и функциям ---
    const selectRes = await userClient.from("password_change_cooldowns").select("*");
    check(
      "authenticated не может читать таблицу кулдауна",
      Boolean(selectRes.error) || (selectRes.data?.length ?? 0) === 0,
      selectRes.error?.message ?? `rows=${selectRes.data?.length ?? 0}`,
    );

    const insertRes = await userClient
      .from("password_change_cooldowns")
      .insert({ user_id: userId, last_changed_at: new Date(0).toISOString() });
    check(
      "authenticated не может вставить строку кулдауна",
      Boolean(insertRes.error),
      insertRes.error?.message ?? "insert unexpectedly allowed",
    );

    const updateRes = await userClient
      .from("password_change_cooldowns")
      .update({ last_changed_at: new Date(0).toISOString() })
      .eq("user_id", userId)
      .select();
    check(
      "authenticated не может изменить строку кулдауна",
      Boolean(updateRes.error) || (updateRes.data?.length ?? 0) === 0,
      updateRes.error?.message ?? `rows=${updateRes.data?.length ?? 0}`,
    );

    const deleteRes = await userClient
      .from("password_change_cooldowns")
      .delete()
      .eq("user_id", userId)
      .select();
    check(
      "authenticated не может удалить строку кулдауна",
      Boolean(deleteRes.error) || (deleteRes.data?.length ?? 0) === 0,
      deleteRes.error?.message ?? `rows=${deleteRes.data?.length ?? 0}`,
    );

    const claimAsUser = await userClient.rpc("claim_password_change", { p_user_id: userId });
    check(
      "authenticated не может вызвать claim_password_change",
      Boolean(claimAsUser.error),
      claimAsUser.error?.message ?? "rpc unexpectedly allowed",
    );

    const confirmAsUser = await userClient.rpc("confirm_password_change", {
      p_user_id: userId,
      p_claim_token: randomUUID(),
    });
    check(
      "authenticated не может вызвать confirm_password_change",
      Boolean(confirmAsUser.error),
      confirmAsUser.error?.message ?? "rpc unexpectedly allowed",
    );

    const releaseAsUser = await userClient.rpc("release_password_change", {
      p_user_id: userId,
      p_claim_token: randomUUID(),
    });
    check(
      "authenticated не может вызвать release_password_change",
      Boolean(releaseAsUser.error),
      releaseAsUser.error?.message ?? "rpc unexpectedly allowed",
    );

    // --- Атомарность: два параллельных claim ---
    const [claimA, claimB] = await Promise.all([claim(userId), claim(userId)]);
    const allowed = [claimA, claimB].filter((row) => row?.allowed);
    check(
      "два параллельных claim: ровно один разрешён",
      allowed.length === 1,
      `A=${claimA?.allowed} B=${claimB?.allowed}`,
    );

    const winner = allowed[0];
    if (!winner?.claim_token) throw new Error("winner claim has no token");
    await confirm(userId, winner.claim_token);

    const afterConfirm = await claim(userId);
    check(
      "после успешной смены кулдаун блокирует повтор",
      afterConfirm?.allowed === false && (afterConfirm?.retry_after_seconds ?? 0) > 0,
      `allowed=${afterConfirm?.allowed} retry=${afterConfirm?.retry_after_seconds}`,
    );

    // --- Старый вектор: пользователь пишет password_changed_at в user_metadata ---
    const { error: metadataError } = await userClient.auth.updateUser({
      data: { password_changed_at: new Date(0).toISOString() },
    });
    check(
      "пользователь может записать старый ключ в user_metadata",
      !metadataError,
      metadataError?.message ?? "written",
    );

    const afterMetadata = await claim(userId);
    check(
      "запись password_changed_at в user_metadata не сбрасывает защищённый кулдаун",
      afterMetadata?.allowed === false,
      `allowed=${afterMetadata?.allowed} retry=${afterMetadata?.retry_after_seconds}`,
    );

    // --- release откатывает неудачную попытку ---
    secondUserId = await createUser(`audit-password-release-${stamp}@example.com`, password);
    const releaseClaim = await claim(secondUserId);
    if (!releaseClaim?.claim_token) throw new Error("release claim has no token");
    const released = await release(secondUserId, releaseClaim.claim_token);
    const afterRelease = await claim(secondUserId);
    check(
      "release откатывает резерв, и слот снова доступен",
      released && afterRelease?.allowed === true,
      `released=${released} allowed=${afterRelease?.allowed}`,
    );
    if (afterRelease?.claim_token) await confirm(secondUserId, afterRelease.claim_token);

    // --- Recovery-сессия ---
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
    });
    if (linkError || !linkData.properties?.hashed_token) {
      throw new Error(`generateLink: ${linkError?.message ?? "no hashed_token"}`);
    }

    const recoveryClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: verified, error: verifyError } = await recoveryClient.auth.verifyOtp({
      type: "recovery",
      token_hash: linkData.properties.hashed_token,
    });
    if (verifyError || !verified.session) {
      throw new Error(`verifyOtp(recovery): ${verifyError?.message ?? "no session"}`);
    }

    const recoveryPayload = decodeJwt(verified.session.access_token);
    check(
      "token_hash-flow recovery-сессии не даёт amr=recovery (нужен маркер)",
      !hasRecoveryAmr(recoveryPayload.amr),
      JSON.stringify(recoveryPayload.amr ?? null),
    );
    check(
      "PKCE-flow recovery распознаётся по amr",
      hasRecoveryAmr([{ method: "recovery", timestamp: 1 }]),
    );
    check(
      "обычная сессия не распознаётся как recovery",
      !hasRecoveryAmr(normalAmr),
    );

    const recoveryToken = createRecoveryToken(userId, serviceKey);
    check(
      "подписанный recovery-маркер валиден для своего пользователя",
      verifyRecoveryToken(userId, recoveryToken.value, serviceKey),
    );
    check(
      "recovery-маркер не подходит другому пользователю",
      !verifyRecoveryToken(secondUserId, recoveryToken.value, serviceKey),
    );
    check(
      "recovery-маркер нельзя подделать",
      !verifyRecoveryToken(userId, `${userId}.${Date.now() + 60_000}.forged`, serviceKey),
    );
    check(
      "просроченный recovery-маркер отклоняется",
      !verifyRecoveryToken(
        userId,
        createRecoveryToken(userId, serviceKey, Date.now() - 20 * 60 * 1000).value,
        serviceKey,
      ),
    );
    check(
      "reset без recovery-маркера отклоняется",
      !verifyRecoveryToken(userId, undefined, serviceKey),
    );

    // --- Полный сценарий смены пароля через Auth API (как в action) ---
    // Снимаем кулдаун, чтобы проверить именно recovery-сценарий, а не ожидание.
    const { error: clearCooldownError } = await admin
      .from("password_change_cooldowns")
      .delete()
      .eq("user_id", userId);
    if (clearCooldownError) throw new Error(`clear cooldown: ${clearCooldownError.message}`);

    const recoveryClaim = await claim(userId);
    if (!recoveryClaim?.allowed || !recoveryClaim.claim_token) {
      throw new Error("recovery claim unexpectedly blocked");
    }
    const { error: updateError } = await recoveryClient.auth.updateUser({ password: newPassword });
    if (updateError) throw new Error(`updateUser: ${updateError.message}`);
    await confirm(userId, recoveryClaim.claim_token);

    const signInNew = await signIn(email, newPassword);
    check(
      "после reset новый пароль работает",
      Boolean(signInNew.session.access_token),
    );
  } finally {
    if (userId) await admin.auth.admin.deleteUser(userId);
    if (secondUserId) await admin.auth.admin.deleteUser(secondUserId);
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nИТОГО: ${results.length - failed.length}/${results.length} проверок прошло`);
  if (failed.length > 0) {
    console.error("ПРОВАЛЫ:", failed.map((r) => r.name).join("; "));
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("TEST ERROR:", error);
  process.exit(1);
});
