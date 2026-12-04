"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import MiniSpinner from "@/components/admin/MiniSpinner";
import type { AdminToastMessage } from "@/components/admin/useAdminToast";

type Category = { id: string; name: string; slug: string; description: string | null; display_order: number; is_active: boolean; productCount: number };
type Collection = { id: string; name: string; slug: string; description: string | null; display_order: number; is_active: boolean; auto_new_arrivals: boolean; productIds: string[] };
type Product = { id: string; title: string; status: string; category_id: string };
type EntityKind = "category" | "collection";
const formSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters.").max(60, "Name must be 60 characters or fewer."),
  slug: z.string().trim().min(2, "Enter a URL slug.").max(70).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens."),
  description: z.string().max(240, "Description must be 240 characters or fewer."),
});
type FormValues = z.infer<typeof formSchema>;
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function CategoryCollectionManager({ onToast }: { onToast: (kind: AdminToastMessage["kind"], message: string) => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCollection, setSelectedCollection] = useState("");
  const [tab, setTab] = useState<EntityKind>("category");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ kind: EntityKind; id: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [confirmCategory, setConfirmCategory] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const categoryForm = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { name: "", slug: "", description: "" } });
  const collectionForm = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { name: "", slug: "", description: "" } });

  const load = useCallback(async () => {
    const [categoryResult, collectionResult, productResult, assignmentsResult] = await Promise.all([
      supabase.from("categories").select("id, name, slug, description, display_order, is_active").order("display_order"),
      supabase.from("collections").select("id, name, slug, description, display_order, is_active, auto_new_arrivals").order("display_order"),
      supabase.from("products").select("id, title, status, category_id").order("title").limit(1000),
      supabase.from("product_collections").select("collection_id, product_id"),
    ]);
    const failed = [categoryResult, collectionResult, productResult, assignmentsResult].find((result) => result.error);
    if (failed?.error) throw new Error(failed.error.message);
    const productRows = (productResult.data || []) as Product[];
    const assignments = assignmentsResult.data || [];
    setProducts(productRows);
    setCategories((categoryResult.data || []).map((category) => ({
      ...category,
      productCount: productRows.filter((product) => product.category_id === category.id).length,
    })) as Category[]);
    const productIdsByCollection = new Map<string, string[]>();
    assignments.forEach((assignment) => productIdsByCollection.set(assignment.collection_id, [...(productIdsByCollection.get(assignment.collection_id) || []), assignment.product_id]));
    const nextCollections = (collectionResult.data || []).map((collection) => ({
      ...collection,
      productIds: productIdsByCollection.get(collection.id) || [],
    })) as Collection[];
    setCollections(nextCollections);
    setSelectedCollection((selected) => nextCollections.some((collection) => collection.id === selected) ? selected : nextCollections[0]?.id || "");
  }, [supabase]);

  useEffect(() => {
    let active = true;
    void load().catch((error) => onToast("error", error instanceof Error ? error.message : "Could not load catalog organization data.")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load, onToast]);

  const startCreate = (kind: EntityKind) => {
    setTab(kind);
    setEditing(null);
    categoryForm.reset({ name: "", slug: "", description: "" });
    collectionForm.reset({ name: "", slug: "", description: "" });
  };
  const startEdit = (kind: EntityKind, entity: Category | Collection) => {
    setTab(kind);
    setEditing({ kind, id: entity.id });
    const values = { name: entity.name, slug: entity.slug, description: entity.description || "" };
    if (kind === "category") categoryForm.reset(values);
    else collectionForm.reset(values);
  };

  const saveEntity = async (values: FormValues) => {
    setSaving(true);
    const table = tab === "category" ? "categories" : "collections";
    const existing = tab === "category" ? categories : collections;
    const payload = { name: values.name, slug: values.slug, description: values.description.trim() || null };
    const result = editing?.kind === tab
      ? await supabase.from(table).update(payload).eq("id", editing.id)
      : await supabase.from(table).insert({ ...payload, display_order: existing.length + 1 });
    if (result.error) onToast("error", result.error.message);
    else {
      onToast("success", `${tab === "category" ? "Category" : "Collection"} ${editing ? "updated" : "created"}.`);
      setEditing(null);
      categoryForm.reset({ name: "", slug: "", description: "" });
      collectionForm.reset({ name: "", slug: "", description: "" });
      await load();
    }
    setSaving(false);
  };
  const submitCategory = categoryForm.handleSubmit(saveEntity);
  const submitCollection = collectionForm.handleSubmit(saveEntity);

  const updateVisibility = async (kind: EntityKind, id: string, isActive: boolean) => {
    const table = kind === "category" ? "categories" : "collections";
    const { error } = await supabase.from(table).update({ is_active: !isActive }).eq("id", id);
    if (error) onToast("error", error.message);
    else { onToast("success", `${kind === "category" ? "Category" : "Collection"} ${isActive ? "hidden" : "shown"} on the marketplace.`); await load(); }
  };

  const reorder = async (kind: EntityKind, id: string, direction: -1 | 1) => {
    const list = kind === "category" ? categories : collections;
    const index = list.findIndex((item) => item.id === id);
    const neighbor = list[index + direction];
    if (!neighbor) return;
    const table = kind === "category" ? "categories" : "collections";
    const [first, second] = await Promise.all([
      supabase.from(table).update({ display_order: neighbor.display_order }).eq("id", list[index].id),
      supabase.from(table).update({ display_order: list[index].display_order }).eq("id", neighbor.id),
    ]);
    if (first.error || second.error) onToast("error", first.error?.message || second.error?.message || "Could not reorder items.");
    else await load();
  };

  const deleteCategory = async () => {
    if (!confirmCategory || confirmCategory.productCount > 0) return;
    setDeleting(true);
    const { error } = await supabase.from("categories").delete().eq("id", confirmCategory.id);
    if (error) onToast("error", error.message);
    else { onToast("success", "Category deleted."); await load(); }
    setDeleting(false);
    setConfirmCategory(null);
  };

  const toggleProduct = async (collection: Collection, productId: string, included: boolean) => {
    const result = included
      ? await supabase.from("product_collections").delete().eq("collection_id", collection.id).eq("product_id", productId)
      : await supabase.from("product_collections").insert({ collection_id: collection.id, product_id: productId });
    if (result.error) onToast("error", result.error.message);
    else { await load(); onToast("success", `${included ? "Removed from" : "Added to"} ${collection.name}.`); }
  };

  const toggleAutoNewArrivals = async (collection: Collection) => {
    const { error } = await supabase.from("collections").update({ auto_new_arrivals: !collection.auto_new_arrivals }).eq("id", collection.id);
    if (error) onToast("error", error.message);
    else { await load(); onToast("success", `Automatic new arrivals ${collection.auto_new_arrivals ? "disabled" : "enabled"}.`); }
  };

  const filteredCategories = categories.filter((category) => `${category.name} ${category.slug}`.toLowerCase().includes(search.toLowerCase()));
  const filteredCollections = collections.filter((collection) => `${collection.name} ${collection.slug}`.toLowerCase().includes(search.toLowerCase()));
  const activeCollection = collections.find((collection) => collection.id === selectedCollection) || null;
  const visibleProducts = products.filter((product) => `${product.title} ${product.status}`.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="grid min-h-64 place-items-center rounded-2xl border border-slate-100 bg-white"><MiniSpinner size={22} className="text-blue-600" /></div>;

  return <div className="space-y-5">
    <header className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)] sm:flex-row sm:items-center sm:justify-between">
      <div><h3 className="font-extrabold text-[#0b1b3f]">Categories &amp; Collections</h3><p className="mt-1 text-xs text-slate-500">Organize marketplace navigation and curated product sections.</p></div>
      <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${tab === "category" ? "categories" : "collections"} and products`} className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-72" /></div>
    </header>

    <div className="grid gap-5 xl:grid-cols-2">
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h4 className="font-bold text-[#0b1b3f]">Categories</h4><p className="mt-1 text-[11px] text-slate-500">Each product belongs to one category.</p></div><button onClick={() => startCreate("category")} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white"><Plus size={14}/> Add category</button></div>
        <form onSubmit={submitCategory} className="grid gap-2 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
          <input {...categoryForm.register("name", { onChange: (event) => { if (!editing) categoryForm.setValue("slug", slugify(event.target.value)); } })} placeholder="Category name" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" />
          <input {...categoryForm.register("slug")} placeholder="url-slug" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" />
          <input {...categoryForm.register("description")} placeholder="Short description (optional)" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:col-span-2" />
          {(categoryForm.formState.errors.name || categoryForm.formState.errors.slug || categoryForm.formState.errors.description) && <p className="text-xs text-rose-600 sm:col-span-2">{categoryForm.formState.errors.name?.message || categoryForm.formState.errors.slug?.message || categoryForm.formState.errors.description?.message}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => startCreate("category")} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500">Clear</button><button disabled={saving || tab !== "category"} type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving && tab === "category" ? "Saving…" : editing?.kind === "category" ? "Save category" : "Create category"}</button></div>
        </form>
        <div className="divide-y divide-slate-100">
          {filteredCategories.map((category, index) => <div key={category.id} className="flex items-center gap-2 px-4 py-3 sm:px-5"><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><b className="truncate text-sm text-slate-800">{category.name}</b><span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${category.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{category.is_active ? "Visible" : "Hidden"}</span></div><p className="mt-0.5 truncate text-[10px] text-slate-400">/{category.slug} · {category.productCount} products</p></div><button disabled={!index} onClick={() => void reorder("category", category.id, -1)} title="Move up" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"><ArrowUp size={14}/></button><button disabled={index === categories.length - 1} onClick={() => void reorder("category", category.id, 1)} title="Move down" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"><ArrowDown size={14}/></button><button onClick={() => startEdit("category", category)} title="Edit category" className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"><Pencil size={14}/></button><button onClick={() => void updateVisibility("category", category.id, category.is_active)} title={category.is_active ? "Hide category" : "Show category"} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">{category.is_active ? <EyeOff size={14}/> : <Eye size={14}/>}</button><button disabled={category.productCount > 0} onClick={() => setConfirmCategory(category)} title={category.productCount > 0 ? "Move its products before deleting" : "Delete category"} className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30"><Trash2 size={14}/></button></div>)}
          {filteredCategories.length === 0 && <p className="p-8 text-center text-xs text-slate-400">No categories match this search.</p>}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h4 className="font-bold text-[#0b1b3f]">Collections</h4><p className="mt-1 text-[11px] text-slate-500">Curated groups for marketplace home sections.</p></div><button onClick={() => startCreate("collection")} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white"><Plus size={14}/> Add collection</button></div>
        <form onSubmit={submitCollection} className="grid gap-2 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
          <input {...collectionForm.register("name", { onChange: (event) => { if (!editing) collectionForm.setValue("slug", slugify(event.target.value)); } })} placeholder="Collection name" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" />
          <input {...collectionForm.register("slug")} placeholder="url-slug" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" />
          <input {...collectionForm.register("description")} placeholder="Short description (optional)" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:col-span-2" />
          {(collectionForm.formState.errors.name || collectionForm.formState.errors.slug || collectionForm.formState.errors.description) && <p className="text-xs text-rose-600 sm:col-span-2">{collectionForm.formState.errors.name?.message || collectionForm.formState.errors.slug?.message || collectionForm.formState.errors.description?.message}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => startCreate("collection")} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500">Clear</button><button disabled={saving || tab !== "collection"} type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving && tab === "collection" ? "Saving…" : editing?.kind === "collection" ? "Save collection" : "Create collection"}</button></div>
        </form>
        <div className="divide-y divide-slate-100">
          {filteredCollections.map((collection, index) => <div key={collection.id} className={`flex items-center gap-2 px-4 py-3 sm:px-5 ${selectedCollection === collection.id ? "bg-blue-50/60" : ""}`}><button onClick={() => setSelectedCollection(collection.id)} className="min-w-0 flex-1 text-left"><div className="flex items-center gap-2"><b className="truncate text-sm text-slate-800">{collection.name}</b><span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${collection.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{collection.is_active ? "Visible" : "Hidden"}</span></div><p className="mt-0.5 truncate text-[10px] text-slate-400">/{collection.slug} · {collection.auto_new_arrivals ? "automatic + curated" : `${collection.productIds.length} products`}</p></button><button disabled={!index} onClick={() => void reorder("collection", collection.id, -1)} title="Move up" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"><ArrowUp size={14}/></button><button disabled={index === collections.length - 1} onClick={() => void reorder("collection", collection.id, 1)} title="Move down" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"><ArrowDown size={14}/></button><button onClick={() => startEdit("collection", collection)} title="Edit collection" className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"><Pencil size={14}/></button><button onClick={() => void updateVisibility("collection", collection.id, collection.is_active)} title={collection.is_active ? "Hide collection" : "Show collection"} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">{collection.is_active ? <EyeOff size={14}/> : <Eye size={14}/>}</button></div>)}
          {filteredCollections.length === 0 && <p className="p-8 text-center text-xs text-slate-400">No collections match this search.</p>}
        </div>
      </section>
    </div>

    {activeCollection && <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h4 className="font-bold text-[#0b1b3f]">Products in {activeCollection.name}</h4><p className="mt-1 text-[11px] text-slate-500">Select products to add or remove from this collection.</p></div>{activeCollection.slug === "new-arrivals" && <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={activeCollection.auto_new_arrivals} onChange={() => void toggleAutoNewArrivals(activeCollection)} className="accent-blue-600"/> Automatically include products from the last 30 days</label>}</div>
      <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
        {visibleProducts.map((product) => { const included = activeCollection.productIds.includes(product.id); return <label key={product.id} className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-slate-50"><input type="checkbox" checked={included} onChange={() => void toggleProduct(activeCollection, product.id, included)} className="h-4 w-4 accent-blue-600"/><span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">{product.title}</span><span className="text-[10px] text-slate-400">{product.status.replaceAll("_", " ")}</span>{included && <Check size={14} className="text-emerald-600"/>}</label>; })}
        {visibleProducts.length === 0 && <p className="p-8 text-center text-xs text-slate-400">No products match this search.</p>}
      </div>
    </section>}

    <ConfirmDialog open={Boolean(confirmCategory)} title="Delete category?" message={confirmCategory ? `Delete ${confirmCategory.name}? This action cannot be undone.` : ""} confirmLabel="Delete category" loading={deleting} onConfirm={() => void deleteCategory()} onCancel={() => setConfirmCategory(null)} />
  </div>;
}
