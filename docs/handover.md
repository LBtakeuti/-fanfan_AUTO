# fanfan-auto 引き継ぎ書

作成日：2026年3月31日

---

## 1. サービス概要

**fanfan-auto** は、登録したアーティストの公式サイトを定期的に巡回し、ツアー・ライブ情報を自動で検出して Discord に通知するシステムです。

```
監視URL登録 → 自動スクレイピング（Firecrawl）→ AI判定（Claude）→ Discord通知
```

### 主な機能

| 機能 | 説明 |
|------|------|
| 自動収集 | 登録したURLを1日2回（JST 9:00・21:00）自動でチェック |
| AI判定 | 取得したニュースがツアー・ライブ関連かをAIで判定 |
| Discord通知 | ツアー関連と判定されたニュースをアーティスト別の指定チャンネルに自動投稿 |
| 重複排除 | 同じニュースを二度通知しない |
| エラー通知 | 収集失敗時に管理者Discordチャンネルに通知 |
| 管理画面 | アーティスト・URL・通知先をブラウザから管理 |

### アクセスURL

- **本番環境**：https://fanfan-auto.kubo.hexabase.io

---

## 2. 技術スタック

| レイヤー | 技術 |
|---------|------|
| フロントエンド・API | Next.js 16（TypeScript） |
| データベース | Supabase（PostgreSQL） |
| インフラ | Kubernetes（Hexabase Kubo） |
| コンテナレジストリ | Harbor（harbor.hexabase.io） |
| スクレイピング | Firecrawl |
| AI判定 | Anthropic Claude |
| 通知 | Discord Webhook |

---

## 3. 外部サービス一覧

| サービス | 用途 | 管理画面URL |
|---------|------|------------|
| **Supabase** | データベース | https://supabase.com/dashboard/project/zoucdjqtjkgcjwvfsmgg |
| **Firecrawl** | Webスクレイピング | https://firecrawl.dev/app |
| **Anthropic** | AI判定 | https://console.anthropic.com |
| **Hexabase Kubo** | Kubernetesインフラ | https://app.kubo.hexabase.io |
| **Harbor** | Dockerイメージ保管 | https://harbor.hexabase.io/harbor/projects/30/repositories |

---

## 4. 環境変数一覧

本番環境の環境変数は Kubernetes の ConfigMap / Secret（`infra/k8s/configmap.yaml`）で管理しています。
**実際の値は別途 1Password で共有します。**

| 変数名 | 用途 | 取得元 |
|--------|------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | SupabaseプロジェクトURL | Supabase → Project Settings → API |
| `SUPABASE_ANON_KEY` | Supabase公開APIキー | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase管理者APIキー（⚠️厳重管理） | Supabase → Project Settings → API |
| `FIRECRAWL_API_KEY` | FirecrawlのAPIキー | Firecrawl → API Keys |
| `ANTHROPIC_API_KEY` | AnthropicのAPIキー | Anthropic Console → API Keys |
| `CRON_SECRET` | 定期収集APIの不正実行防止トークン | 任意のランダム文字列（変更不要） |

---

## 5. インフラ構成

```
[ユーザー] → HTTPS → [Caddy / fanfan-auto.kubo.hexabase.io]
                           ↓
                    [Traefik Ingress]
                           ↓
                    [fanfan-auto Pod]
                           ↓
              [Supabase DB] [Discord] [Firecrawl] [Anthropic]
```

### Kubernetes リソース（`infra/k8s/`）

| ファイル | 内容 |
|---------|------|
| `configmap.yaml` | ConfigMap（公開env）+ Secret（機密env） |
| `deployment.yaml` | Deployment + Service |
| `ingress.yaml` | Ingress（Traefik / fanfan-auto.kubo.hexabase.io） |
| `cronjob.yaml` | 定期収集・クリーンアップのCronJob |
| `clusterissuer.yaml` | TLS証明書設定 |

### 定期実行スケジュール

| ジョブ | 実行時刻（UTC） | 実行時刻（JST） | 内容 |
|--------|--------------|----------------|------|
| ニュース収集 | 0:00・12:00 | 9:00・21:00 | 監視URLを巡回して通知 |
| 期限切れ削除 | 3:00 | 12:00 | 1ヶ月以上前のニュースを削除 |

---

## 6. コードベース構成

```
src/
├── app/
│   ├── (admin)/         # 管理画面ページ（ログイン必須）
│   │   ├── artists/     # アーティスト管理
│   │   ├── watch-urls/  # 監視URL管理
│   │   ├── news/        # ニュース一覧
│   │   ├── logs/        # 収集ログ
│   │   └── settings/    # Webhook設定
│   ├── api/
│   │   ├── admin/       # 管理API
│   │   ├── auth/        # ログイン・ログアウト
│   │   └── cron/        # 定期収集API
│   └── login/           # ログイン画面
├── lib/
│   ├── ai.ts            # AI判定ロジック
│   ├── collector/       # ニュース収集ロジック
│   ├── firecrawl.ts     # Firecrawl連携
│   ├── notification.ts  # Discord通知
│   ├── retry.ts         # リトライユーティリティ
│   └── supabase.ts      # Supabaseクライアント
└── proxy.ts             # 認証ミドルウェア
infra/
├── k8s/                 # Kubernetesマニフェスト
└── schema.sql           # DBスキーマ定義
docs/
├── handover.md          # 本ドキュメント
├── user-guide.md        # ユーザー向け操作ガイド
├── kubo-deploy-flow.md  # デプロイ手順（詳細図あり）
└── reset-data.sql       # データ全削除SQL（緊急用）
```

---

## 7. データベース構成

Supabase（PostgreSQL）に以下のテーブルがあります。

| テーブル名 | 用途 |
|-----------|------|
| `artists` | アーティスト情報 |
| `artist_watch_urls` | 監視URL（アーティストごと） |
| `artist_webhook_assignments` | アーティストと通知先WebhookのM2M紐付け |
| `discord_webhooks` | Discord通知先Webhook URL |
| `news_items` | 収集したニュース |
| `collection_logs` | 収集実行ログ |

スキーマは `infra/schema.sql` に記載されています。

---

## 8. ユーザー管理

ログインは Supabase Auth（メール＋パスワード）で行います。

- ユーザー管理：https://supabase.com/dashboard/project/zoucdjqtjkgcjwvfsmgg/auth/users
- ユーザーの追加・削除・パスワード変更はSupabaseダッシュボードから実施
- パスワードを直接変更する場合は Supabase SQL Editor で以下を実行：

```sql
UPDATE auth.users
SET encrypted_password = crypt('新しいパスワード', gen_salt('bf'))
WHERE email = '対象メールアドレス';
```

---

## 9. デプロイ手順

コードを変更して本番に反映する手順です。詳細は `docs/kubo-deploy-flow.md` を参照。

### 前提条件

- Docker（OrbStack）が起動していること
- Harbor（`harbor.hexabase.io`）へのログイン権限
- kubeconfig（`.claude/bellinfo-oshikatsu-kubeconfig.yaml`）へのアクセス

### 手順

```bash
# 1. ローカルビルド
cd '/path/to/fanfan-auto'
pnpm build

# 2. Dockerイメージビルド & プッシュ（linux/amd64 必須）
docker login harbor.hexabase.io -u <username>
docker buildx build --platform linux/amd64 \
  -t harbor.hexabase.io/bellinfo/fanfan-auto:latest \
  --push .

# 3. Kubernetesデプロイ
kubectl --kubeconfig .claude/bellinfo-oshikatsu-kubeconfig.yaml apply -f infra/k8s/
kubectl --kubeconfig .claude/bellinfo-oshikatsu-kubeconfig.yaml rollout restart deployment/fanfan-auto -n bellinfo

# 4. 完了確認
kubectl --kubeconfig .claude/bellinfo-oshikatsu-kubeconfig.yaml get pods -n bellinfo
```

### 環境変数のみ変更する場合（コード変更不要）

```bash
# configmap.yaml を編集後
kubectl --kubeconfig .claude/bellinfo-oshikatsu-kubeconfig.yaml apply -f infra/k8s/configmap.yaml
kubectl --kubeconfig .claude/bellinfo-oshikatsu-kubeconfig.yaml rollout restart deployment/fanfan-auto -n bellinfo
```

---

## 10. 障害対応

### Pod が起動しない（CrashLoopBackOff）

```bash
kubectl --kubeconfig .claude/bellinfo-oshikatsu-kubeconfig.yaml \
  logs -n bellinfo deployment/fanfan-auto
```

ログを確認して原因を特定する。よくある原因：
- 環境変数の設定ミス（Supabase URL/Keyの不一致など）
- ビルドエラーが含まれたイメージをプッシュしてしまった

### 通知が来なくなった

1. 管理画面 `/settings` → Webhookが有効になっているか確認
2. 管理画面 `/watch-urls` → URLがエラーでOFFになっていないか確認
3. 管理画面 `/logs` → エラー数が増えていないか確認
4. Supabase → `artist_webhook_assignments` テーブルにWebhookが割り当てられているか確認

### 監視URLが自動無効化された

3回連続でスクレイピングが失敗するとURLが自動でOFFになります。
管理画面 `/watch-urls` から原因を確認してONに戻してください。

### Firecrawlのクレジットが枯渇した

Firecrawl の Billing ページでプラン状況を確認し、必要に応じてアップグレードしてください。

---

## 11. 月次確認事項

| 確認項目 | 場所 | 目安 |
|---------|------|------|
| 収集エラー数 | 管理画面 `/logs` | エラーが増え続けていないか |
| 無効化されたURL | 管理画面 `/watch-urls` | 赤丸のURLがないか |
| Firecrawl利用量 | Firecrawl Billing | クレジット残量 |
| Anthropic利用額 | Anthropic Billing | 月額コスト確認 |
| Supabase DB容量 | Supabase ダッシュボード | ストレージ使用量 |

---

## 12. 費用の目安

| サービス | プラン | 月額目安 |
|---------|--------|---------|
| Hexabase Kubo | 従量課金 | 別途確認 |
| Supabase | Free（500MB）または Pro（$25〜） | 小規模なら無料 |
| Firecrawl | Hobby（$16/月） | $16 |
| Anthropic | 従量課金 | 数百円〜（ニュース量による） |

---

## 13. リポジトリ・コード管理

- **Git リポジトリ**：ソースコードはGitで管理されています
- `.env.local`（ローカル開発用）と `infra/k8s/configmap.yaml`（本番用）は `.gitignore` で保護されていますが、`configmap.yaml` は機密値を含むため**Gitにコミットしないよう注意**してください
- 本番の環境変数は 1Password で別途共有します

---

*操作方法の詳細は `docs/user-guide.md` を参照してください。*
