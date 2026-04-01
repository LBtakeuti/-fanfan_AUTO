# Kubo (Hexabase) デプロイフロー

## 前提条件
- OrbStack 起動済み
- Harbor レジストリの認証情報
- `.claude/bellinfo-oshikatsu-kubeconfig.yaml` が存在

---

## デプロイフロー図

```mermaid
flowchart TD
    A([開始]) --> B

    subgraph PREP["① 事前確認"]
        B[OrbStack を起動\nopen /Applications/OrbStack.app]
        B --> C{next.config.ts\noutput: 'standalone'\nになっているか?}
        C -- No --> D[next.config.ts を修正\noutput: 'standalone' を追加]
        D --> E
        C -- Yes --> E[環境変数を確認\ninfra/k8s/configmap.yaml]
    end

    subgraph BUILD["② ローカルビルド"]
        E --> F["pnpm build\n※ Dockerコンテナ内は遅いのでローカルで実行"]
        F --> G{ビルド成功?}
        G -- No --> H[エラーを修正して再ビルド]
        H --> F
        G -- Yes --> I[.next/standalone が生成されたことを確認]
    end

    subgraph DOCKER["③ Dockerイメージ ビルド & プッシュ"]
        I --> J["Harbor にログイン\ndocker login harbor.hexabase.io -u takeuchi"]
        J --> K["イメージビルド & プッシュ\ndocker buildx build --platform linux/amd64\n  -t harbor.hexabase.io/bellinfo/<app>:latest\n  --push ."]
        K --> L{プッシュ成功?}
        L -- No --> M[認証/Dockerfile を確認]
        M --> J
        L -- Yes --> N[Harbor に\nイメージが存在することを確認]
    end

    subgraph K8S["④ Kubernetes リソース適用"]
        N --> O{初回デプロイ?}
        O -- Yes --> P["Namespace 作成\nkubectl create namespace bellinfo"]
        P --> Q["Harbor Pull Secret 作成\nkubectl create secret docker-registry\n  harbor-registry-secret ..."]
        Q --> R
        O -- No --> R["マニフェストを適用\nkubectl apply -f infra/k8s/"]
        R --> S["デプロイ確認\nkubectl get pods -n bellinfo"]
        S --> T{Pod が\nRunning?}
        T -- No --> U[ログを確認\nkubectl logs -n bellinfo <pod>]
        U --> R
        T -- Yes --> V[完了]
    end

    V --> W([https://fanfan-auto.kubo.hexabase.io\nでアクセス確認])

    style PREP fill:#e8f4f8,stroke:#2196F3
    style BUILD fill:#e8f5e9,stroke:#4CAF50
    style DOCKER fill:#fff3e0,stroke:#FF9800
    style K8S fill:#fce4ec,stroke:#E91E63
```

---

## 環境変数の変更フロー

```mermaid
flowchart LR
    A[infra/k8s/configmap.yaml\nを編集] --> B["kubectl apply -f\ninfra/k8s/configmap.yaml"]
    B --> C["kubectl rollout restart\ndeployment/fanfan-auto -n bellinfo"]
    C --> D[反映完了]

    style A fill:#fff9c4,stroke:#F9A825
    style D fill:#e8f5e9,stroke:#4CAF50
```

---

## インフラ構成図

```mermaid
graph TB
    User["ユーザー\nブラウザ"] -->|HTTPS :443| Caddy

    subgraph Hexabase["Hexabase Platform (202.208.80.148)"]
        Caddy["Caddy\n*.kubo.hexabase.io\nTLS終端"]
    end

    Caddy -->|HTTP\nHost: fanfan-auto.kubo.hexabase.io| Traefik

    subgraph K3S["k3s クラスター"]
        Traefik["Traefik\nIngress Controller"]
        Traefik --> Service["fanfan-auto\nService :80"]
        Service --> Pod["fanfan-auto\nPod :3000"]

        subgraph Config["設定"]
            CM["ConfigMap\nfanfan-auto-config"]
            Secret["Secret\nfanfan-auto-secret"]
        end

        Pod -.->|envFrom| CM
        Pod -.->|envFrom| Secret
    end

    Harbor["Harbor Registry\nharbor.hexabase.io/bellinfo/\nfanfan-auto:latest"] -->|imagePull| Pod

    style Hexabase fill:#e3f2fd,stroke:#1565C0
    style K3S fill:#f3e5f5,stroke:#6A1B9A
    style Config fill:#fff8e1,stroke:#F57F17
```

---

## ファイル構成

```
infra/k8s/
├── configmap.yaml    # ConfigMap (公開env) + Secret (機密env)
├── deployment.yaml   # Deployment + Service (ClusterIP :80)
└── ingress.yaml      # Ingress (Traefik / fanfan-auto.kubo.hexabase.io)
```

## よく使うコマンド

```bash
export KUBECONFIG=".claude/bellinfo-oshikatsu-kubeconfig.yaml"

# Pod 確認
kubectl get pods -n bellinfo

# ログ確認
kubectl logs -n bellinfo deployment/fanfan-auto

# 再起動
kubectl rollout restart deployment/fanfan-auto -n bellinfo

# 環境変数更新後の反映
kubectl apply -f infra/k8s/configmap.yaml
kubectl rollout restart deployment/fanfan-auto -n bellinfo
```
