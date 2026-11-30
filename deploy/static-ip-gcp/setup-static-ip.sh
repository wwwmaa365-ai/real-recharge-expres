#!/usr/bin/env bash
# ==============================================================================
# Recharge Expres — Permanent Static Public IPv4 Setup on Google Cloud (Cloud NAT)
# ==============================================================================
# Provisions ONE real, permanent, reserved Static Public IPv4 address in your
# Google Cloud project and routes 100% of Cloud Run outbound traffic through it
# so saralrecharge.co.in always sees the exact same whitelisted IPv4 address.
#
# Usage:
#   export GCP_PROJECT_ID="your-gcp-project-id"
#   export CLOUD_RUN_SERVICE="recharge-expres"
#   export GCP_REGION="asia-east1"
#   bash deploy/static-ip-gcp/setup-static-ip.sh
# ==============================================================================

set -euo pipefail

GCP_PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID to your Google Cloud project ID}"
GCP_REGION="${GCP_REGION:-asia-east1}"
CLOUD_RUN_SERVICE="${CLOUD_RUN_SERVICE:-recharge-expres}"
VPC_NETWORK="${VPC_NETWORK:-default}"
VPC_SUBNET="${VPC_SUBNET:-default}"
STATIC_IP_NAME="${STATIC_IP_NAME:-recharge-expres-static-ip}"
ROUTER_NAME="${ROUTER_NAME:-recharge-expres-nat-router}"
NAT_NAME="${NAT_NAME:-recharge-expres-cloud-nat}"

echo "================================================================"
echo " Recharge Expres — Reserving Permanent Static Public IPv4"
echo " Project: $GCP_PROJECT_ID | Region: $GCP_REGION"
echo "================================================================"

gcloud config set project "$GCP_PROJECT_ID"

echo "[1/5] Enabling required Google Cloud networking APIs..."
gcloud services enable compute.googleapis.com run.googleapis.com vpcaccess.googleapis.com

echo "[2/5] Reserving permanent regional Static External IPv4 ($STATIC_IP_NAME)..."
if ! gcloud compute addresses describe "$STATIC_IP_NAME" --region="$GCP_REGION" >/dev/null 2>&1; then
  gcloud compute addresses create "$STATIC_IP_NAME" \
    --region="$GCP_REGION" \
    --network-tier=PREMIUM
fi

RESERVED_STATIC_IP=$(gcloud compute addresses describe "$STATIC_IP_NAME" \
  --region="$GCP_REGION" \
  --format="value(address)")

echo "  -> Reserved Permanent Static Public IPv4: $RESERVED_STATIC_IP"

echo "[3/5] Creating Cloud Router ($ROUTER_NAME)..."
if ! gcloud compute routers describe "$ROUTER_NAME" --region="$GCP_REGION" >/dev/null 2>&1; then
  gcloud compute routers create "$ROUTER_NAME" \
    --network="$VPC_NETWORK" \
    --region="$GCP_REGION"
fi

echo "[4/5] Attaching Cloud NAT ($NAT_NAME) with Static IPv4 ($RESERVED_STATIC_IP)..."
if ! gcloud compute routers nats describe "$NAT_NAME" \
  --router="$ROUTER_NAME" \
  --region="$GCP_REGION" >/dev/null 2>&1; then
  gcloud compute routers nats create "$NAT_NAME" \
    --router="$ROUTER_NAME" \
    --region="$GCP_REGION" \
    --nat-all-subnet-ip-ranges \
    --nat-external-ip-pool="$STATIC_IP_NAME"
fi

echo "[5/5] Routing 100% of Cloud Run ($CLOUD_RUN_SERVICE) egress through Direct VPC + Cloud NAT..."
if gcloud run services describe "$CLOUD_RUN_SERVICE" --region="$GCP_REGION" >/dev/null 2>&1; then
  gcloud run services update "$CLOUD_RUN_SERVICE" \
    --region="$GCP_REGION" \
    --network="$VPC_NETWORK" \
    --subnet="$VPC_SUBNET" \
    --vpc-egress=all-traffic \
    --update-env-vars="CLOUD_NAT_STATIC_IP=$RESERVED_STATIC_IP"
else
  echo "  -> Cloud Run service '$CLOUD_RUN_SERVICE' not yet deployed in $GCP_REGION."
  echo "  -> When deploying, pass: --network=$VPC_NETWORK --subnet=$VPC_SUBNET --vpc-egress=all-traffic --set-env-vars=CLOUD_NAT_STATIC_IP=$RESERVED_STATIC_IP"
fi

echo ""
echo "================================================================"
echo " SUCCESS! PERMANENT STATIC PUBLIC IPv4 READY:"
echo "   $RESERVED_STATIC_IP"
echo ""
echo " Next steps:"
echo "   1. Whitelist $RESERVED_STATIC_IP once in saralrecharge.co.in -> API Settings / IP Whitelist"
echo "   2. Open Recharge Expres Admin Panel -> Click 'Verify Public IP & Saral API'"
echo "   3. Confirm IP Status = WHITELISTED & Static Egress = CLOUD_NAT_STATIC_IP"
echo "================================================================"
