import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";
import { useCart } from "../context/CartContext";

function Stars({ value }) {
  const full = Math.round(value || 0);
  return (
    <span className="rv-stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= full ? "on" : ""}>★</span>
      ))}
    </span>
  );
}

export default function ProductDetails() {
  const params = useParams();
  const idOrSlug = params.slug || params.id || params.idOrSlug;
  const { addToCart, isWished, toggleWishlist, hasAlert, toggleAlert } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("ok");

  const [reviews, setReviews] = useState([]);
  const [canReview, setCanReview] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [myComment, setMyComment] = useState("");
  const [rvMsg, setRvMsg] = useState("");
  const [rvErr, setRvErr] = useState(false);
  const [rvSaving, setRvSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setQty(1);
    setActiveImg(0);
    api
      .getProduct(idOrSlug)
      .then((res) => {
        if (cancelled) return;
        setProduct(res?.product || res?.data || res);
      })
      .catch((err) => !cancelled && setError(err.message || "Product not found."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [idOrSlug]);

  const productId = product?._id;

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    setRvMsg("");
    api.getReviews(productId)
      .then((d) => !cancelled && setReviews(d.reviews || []))
      .catch(() => {});
    api.canReview(productId)
      .then((d) => {
        if (cancelled) return;
        setCanReview(!!d.canReview);
        if (d.myReview) {
          setMyRating(d.myReview.rating);
          setMyComment(d.myReview.comment);
        } else {
          setMyRating(0);
          setMyComment("");
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (loading) return <div className="container state-box">Loading product...</div>;

  if (error || !product)
    return (
      <div className="container state-box error">
        <p>{error || "Product not found."}</p>
        <Link to="/shop" className="btn-small">Back to shop</Link>
      </div>
    );

  const images = product.images?.length ? product.images : ["/images/hero.jpg"];
  const inStock = product.stock > 0;
  const maxQty = Math.min(product.stock || 1, 10);
  const wished = isWished(product._id);
  const reminded = hasAlert(product._id);

  const avg = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : 0;

  const showNotice = (text, type = "ok") => {
    setNotice(text);
    setNoticeType(type);
    setTimeout(() => setNotice(""), 4000);
  };

  const handleAdd = async () => {
    try {
      await addToCart(product._id, qty);
      showNotice("Added to cart ✓", "ok");
    } catch (err) {
      showNotice(err.message || "Could not add to cart.", "err");
    }
  };

  const handleWish = async () => {
    try {
      await toggleWishlist(product._id);
      showNotice(wished ? "Removed from wishlist." : "Saved to wishlist ♥", "ok");
    } catch (err) {
      showNotice(err.message || "Could not update wishlist.", "err");
    }
  };

  const handleRemind = async () => {
    try {
      await toggleAlert(product._id);
      showNotice(
        reminded ? "Reminder removed." : "Done! We will remind you on the Alerts page when it is back.",
        "ok"
      );
    } catch (err) {
      showNotice(err.message || "Could not update reminder.", "err");
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setRvMsg("");
    setRvErr(false);
    if (!myRating) {
      setRvErr(true);
      return setRvMsg("Please choose a star rating.");
    }
    setRvSaving(true);
    try {
      const d = await api.addReview(product._id, { rating: myRating, comment: myComment });
      setReviews(d.reviews || []);
      setRvMsg(d.message || "Thanks for your review!");
    } catch (err) {
      setRvErr(true);
      setRvMsg(err.message || "Could not save your review.");
    } finally {
      setRvSaving(false);
    }
  };

  return (
    <div className="container pd-page">
      <nav className="pd-crumbs">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <span>{product.name}</span>
      </nav>

      <div className="pd-layout">
        <div className="pd-gallery">
          <img className="pd-main-img" src={images[activeImg]} alt={product.name} />
          {images.length > 1 && (
            <div className="pd-thumbs">
              {images.map((src, i) => (
                <img key={src + i} src={src} alt="" className={i === activeImg ? "active" : ""} onClick={() => setActiveImg(i)} />
              ))}
            </div>
          )}
        </div>

        <div className="pd-info">
          {product.isMysteryJar && <span className="pd-tag">Mystery Jar</span>}
          <h1>{product.name}</h1>
          <div className="pd-rating">
            ★ {reviews.length ? avg : product.rating || 0}{" "}
            <span>({reviews.length || product.numReviews || 0} reviews)</span>
          </div>
          <div className="pd-price">₹{product.price}</div>

          <p className="pd-desc">{product.description}</p>

          <ul className="pd-meta">
            {product.colour && (<li><strong>Colour:</strong> {product.colour}</li>)}
            {product.isMysteryJar && product.approxItems && (
              <li><strong>Approx items:</strong> {product.approxItems} (contents are a surprise)</li>
            )}
            {product.isMysteryJar && product.jarSize && (<li><strong>Jar size:</strong> {product.jarSize}</li>)}
            {product.isPersonalizable && (<li><strong>Personalization:</strong> Available</li>)}
          </ul>

          <p className={inStock ? "pd-stock ok" : "pd-stock out"}>
            {!inStock ? "Out of stock" : product.stock <= 5 ? `Only ${product.stock} left` : "In stock"}
          </p>

          {inStock && (
            <div className="pd-qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>+</button>
            </div>
          )}

          <div className="pd-actions">
            {inStock ? (
              <button type="button" className="btn-primary" onClick={handleAdd}>
                Add to Cart
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={handleRemind}>
                {reminded ? "✓ Reminder set (tap to remove)" : "🔔 Remind me when back in stock"}
              </button>
            )}
            <button type="button" className="btn-outline" onClick={handleWish}>
              {wished ? "♥ In Wishlist" : "♡ Wishlist"}
            </button>
          </div>
          {notice && (
            <p className={`pd-notice ${noticeType === "err" ? "err" : ""}`}>
              {notice} {noticeType === "ok" && notice.includes("cart") && <Link to="/cart">View cart</Link>}
            </p>
          )}
        </div>
      </div>

      <section className="pd-reviews">
        <h2>Customer Reviews</h2>

        {reviews.length > 0 && (
          <div className="rv-summary">
            <strong>{avg}</strong> <Stars value={avg} /> <span>based on {reviews.length} review(s)</span>
          </div>
        )}

        {canReview ? (
          <form className="rv-form" onSubmit={submitReview}>
            <h3>Write a review</h3>
            <div className="rv-picker">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={n <= myRating ? "on" : ""}
                  onClick={() => setMyRating(n)}
                  aria-label={`${n} star`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              maxLength={500}
              placeholder="Share your experience (3 to 500 characters)"
              value={myComment}
              onChange={(e) => setMyComment(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary" disabled={rvSaving}>
              {rvSaving ? "Saving..." : "Submit review"}
            </button>
            {rvMsg && <p className={`rv-msg ${rvErr ? "err" : ""}`}>{rvMsg}</p>}
          </form>
        ) : (
          <p className="rv-note">Only customers who ordered this product can write a review.</p>
        )}

        {reviews.length === 0 ? (
          <p>No reviews yet.</p>
        ) : (
          reviews.map((r) => (
            <div className="rv-item" key={r._id}>
              <div className="rv-head">
                <strong>{r.userName}</strong>
                <Stars value={r.rating} />
                <span className="rv-date">{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>
              </div>
              <p>{r.comment}</p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}